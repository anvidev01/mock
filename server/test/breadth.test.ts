import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import type { z } from 'zod'
import { eq } from 'drizzle-orm'
import { makeApp, signup } from './helpers.js'
import { FakeLLM } from './fakeLLM.js'
import { outlineStatus } from '../src/ai/prompts.js'
import { interviewTurns, interviews } from '../src/db/schema.js'
import type { LLMProvider, LLMRequest, LLMResult } from '../src/ai/provider.js'

/** Fake interviewer that keeps drilling into Redis unless the prompt forces it to move on. */
class StubbornLLM implements LLMProvider {
  name = 'stubborn'
  calls: LLMRequest[] = []
  async generateJSON<S extends z.ZodType>(schema: S, req: LLMRequest): Promise<LLMResult<z.infer<S>>> {
    this.calls.push(req)
    const q = (topic: string, kind: string) => ({ question: `About ${topic}?`, kind, reason: 'r', topic, bankQuestionId: null })
    let out: unknown
    if (req.task === 'interview_start') out = { plan: { topics: ['Redis', 'Kafka', 'Kubernetes'], notes: 'n' }, first: q('Redis', 'fresh') }
    else {
      const forced = req.user.match(/Ask a fresh question on (\w+) instead/)
      out = { done: false, next: forced ? q(forced[1], 'fresh') : q('Redis', 'follow_up') }
    }
    return { data: schema.parse(out), model: 'stub', inputTokens: 1, outputTokens: 1 }
  }
}

describe('interview breadth (outline tracking)', () => {
  it('outlineStatus tracks covered topics and caps follow-ups per topic at 2', () => {
    const plan = { topics: ['Redis', 'Kafka'] }
    const t = (topic: string, kind: string) => ({ topic, kind })
    const s1 = outlineStatus(plan, ['Kubernetes', 'kafka'], [t('Redis', 'fresh'), t('Redis', 'follow_up')])
    expect(s1.outline).toEqual(['Redis', 'Kafka', 'Kubernetes'])
    expect(s1).toMatchObject({ covered: ['Redis'], uncovered: ['Kafka', 'Kubernetes'], followUpsOnCurrent: 1, mustMove: false })
    const s2 = outlineStatus(plan, [], [t('Redis', 'fresh'), t('Redis', 'follow_up'), t('redis', 'follow_up')])
    expect(s2.mustMove).toBe(true)
    expect(outlineStatus(plan, [], [t('Redis', 'follow_up'), t('Redis', 'follow_up'), t('Kafka', 'fresh')]).mustMove).toBe(false)
  })

  describe('with a fake provider', () => {
    let app: FastifyInstance
    const llm = new StubbornLLM()
    beforeAll(async () => { app = await makeApp({ llm }) })
    afterAll(async () => { await app.close() })

    it('moves to an uncovered topic after 2 follow-ups', async () => {
      const u = await signup(app)
      const id = (await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: { type: 'Subject', durationMinutes: 20, mode: 'text' } })).json().interview.id
      await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/start`, headers: u.auth })
      expect(llm.calls[0].user).toMatch(/spread across the job description's required skills/)
      let s
      for (let i = 0; i < 3; i++) s = (await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/answer`, headers: u.auth, payload: { answer: `answer ${i}` } })).json()
      const topics = s.turns.map((t: { topic: string; kind: string }) => `${t.topic}/${t.kind}`)
      expect(topics).toEqual(['Redis/fresh', 'Redis/follow_up', 'Redis/follow_up', 'Kafka/fresh'])
      const last = llm.calls.filter((c) => c.task === 'interview_turn').at(-2)!
      expect(last.user).toMatch(/MUST be a fresh question on a different topic, preferably Kafka/)
    })
  })
})

describe('text-mode duration from turn timestamps', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = await makeApp({ llm: new FakeLLM({ questions: 2 }) }) })
  afterAll(async () => { await app.close() })

  async function run(spanSeconds: number) {
    const u = await signup(app)
    const id = (await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: { type: 'Subject', durationMinutes: 20, mode: 'text' } })).json().interview.id
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/start`, headers: u.auth })
    for (const a of ['Normalization reduces redundancy.', 'Second normal form removes partial dependencies.'])
      await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/answer`, headers: u.auth, payload: { answer: a } })
    const now = Date.now()
    const db = app.deps.db
    await db.update(interviews).set({ segmentStartedAt: new Date(now - 3600_000) }).where(eq(interviews.id, id))
    const turns = await db.select().from(interviewTurns).where(eq(interviewTurns.interviewId, id))
    for (const t of turns) await db.update(interviewTurns).set({ askedAt: new Date(now - spanSeconds * 1000 - 5000), answeredAt: t.idx === turns.length - 1 ? new Date(now - 5000) : new Date(now - 10_000) }).where(eq(interviewTurns.id, t.id))
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/finish`, headers: u.auth })
    return (await app.inject({ method: 'GET', url: `/api/v1/interviews/${id}`, headers: u.auth })).json().interview
  }

  it('records first question to last answer, and applies the short-session rule to it', async () => {
    expect(await run(40)).toMatchObject({ activeSeconds: 40, countsTowardUsage: false })
    expect(await run(360)).toMatchObject({ activeSeconds: 360, countsTowardUsage: true })
  })
})
