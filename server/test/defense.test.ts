import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import type { z } from 'zod'
import { makeApp, multipartBody, signup } from './helpers.js'
import { FakeLLM } from './fakeLLM.js'
import { subscriptions } from '../src/db/schema.js'
import { parseResume } from '../src/modules/resume/parse.js'
import { applyDefenseEval, extractClaims, isClaim } from '../src/modules/defense.js'
import type { LLMProvider, LLMRequest, LLMResult } from '../src/ai/provider.js'

const dir = path.dirname(fileURLToPath(import.meta.url))
const RESUME = readFileSync(path.join(dir, 'fixtures', 'resume.txt'))

/** FakeLLM plus a defense evaluator: one real quote, one fabricated quote per claim. */
class DefenseFake implements LLMProvider {
  name = 'fake-defense'
  inner = new FakeLLM({ questions: 2 })
  calls: LLMRequest[] = []
  async generateJSON<S extends z.ZodType>(schema: S, req: LLMRequest): Promise<LLMResult<z.infer<S>>> {
    this.calls.push(req)
    if (req.task !== 'defense_evaluate') return this.inner.generateJSON(schema, req)
    const ids = [...req.user.matchAll(/- id=([0-9a-f-]{36})/g)].map((m) => m[1])
    const turns = [...req.user.matchAll(/^Q\d+ \(turn ([0-9a-f-]{36})\): .*\nA\d+: (.*)$/gm)].map((m) => ({ id: m[1], answer: m[2] }))
    const out = {
      claims: ids.map((claimId, i) => ({
        claimId,
        status: i === 0 ? 'demonstrated' : 'demonstrated',
        anglesCovered: ['implementation', 'trade-offs', 'not-an-angle'],
        evidence: i === 0
          ? [{ turnId: turns[0].id, quote: 'quote the candidate never said at all' }, { turnId: turns[0].id, quote: turns[0].answer.slice(0, 40) }]
          : [{ turnId: turns[0].id, quote: 'another fabricated quote that is not there' }],
      })),
    }
    return { data: schema.parse(out), model: 'fake-model', inputTokens: 10, outputTokens: 5 }
  }
}

describe('claim extraction (deterministic)', () => {
  it('extracts project and experience bullets with a verb+object or a number', () => {
    const claims = extractClaims(parseResume(RESUME.toString('utf8')))
    const texts = claims.map((c) => c.text)
    expect(texts).toContain('Reduced p95 latency of the reports endpoint by 38% by adding Redis caching and PostgreSQL indexes')
    expect(texts).toContain('Implemented WebSockets rooms supporting 50 concurrent users per room')
    const proj = claims.find((c) => c.text.startsWith('Designed the PostgreSQL schema'))!
    expect(proj).toMatchObject({ section: 'project', project: 'CampusCart - marketplace for students' })
    expect(claims.find((c) => c.text.startsWith('Built REST APIs'))).toMatchObject({ section: 'experience', project: 'Backend Intern, Finlytics Pvt Ltd (May 2025 - Jul 2025)' })
    // Headings, skills and achievements are not claims.
    expect(texts.some((t) => t.includes('CampusCart - marketplace'))).toBe(false)
    expect(texts.some((t) => t.includes('CodeChef'))).toBe(false)
    expect(claims).toHaveLength(9)
  })
  it('rejects short or verb-less fragments', () => {
    expect(isClaim('React and Node')).toBe(false)
    expect(isClaim('Team player with good communication skills')).toBe(false)
    expect(isClaim('Served 800 monthly users')).toBe(true)
  })
})

describe('applyDefenseEval', () => {
  it('keeps only verbatim quotes and downgrades unevidenced "demonstrated"', () => {
    const base = { userId: 'u', resumeId: 'r', section: 'project', project: 'P', status: 'unassessed', evidenceQuote: null, evidenceTurnId: null, lastAssessedAt: null, createdAt: new Date() }
    const claims = [{ ...base, id: 'c1', text: 'a', angles: ['architecture'] }, { ...base, id: 'c2', text: 'b', angles: [] }]
    const answers = new Map([['t1', 'I chose Redis because the reports query was read-heavy and slow.']])
    const { updates, dropped } = applyDefenseEval(claims, {
      claims: [
        { claimId: 'c1', status: 'demonstrated', anglesCovered: ['Trade-offs', 'bogus'], evidence: [{ turnId: 't1', quote: 'I chose Redis because the reports query' }] },
        { claimId: 'c2', status: 'demonstrated', anglesCovered: [], evidence: [{ turnId: 't1', quote: 'I used Kafka for the event stream' }] },
      ],
    }, answers)
    expect(updates[0]).toMatchObject({ status: 'demonstrated', angles: ['architecture', 'trade-offs'], evidenceQuote: 'I chose Redis because the reports query', evidenceTurnId: 't1' })
    expect(updates[1]).toMatchObject({ status: 'partial', evidenceQuote: null })
    expect(dropped).toBe(1)
  })
})

describe('Resume Defense API', () => {
  let app: FastifyInstance
  const llm = new DefenseFake()
  beforeAll(async () => { app = await makeApp({ llm }) })
  afterAll(async () => { await app.close() })

  async function upload(auth: Record<string, string>) {
    const m = multipartBody('resume.txt', RESUME, 'text/plain')
    const r = await app.inject({ method: 'POST', url: '/api/v1/resumes', headers: { ...auth, ...m.headers }, payload: m.payload })
    expect(r.statusCode).toBe(201)
  }

  it('Free plan is locked with 402 resume_defense_locked', async () => {
    const u = await signup(app)
    await upload(u.auth)
    const r = await app.inject({ method: 'GET', url: '/api/v1/defense/claims', headers: u.auth })
    expect(r.statusCode).toBe(402)
    expect(r.json().error.code).toBe('resume_defense_locked')
    const s = await app.inject({ method: 'POST', url: '/api/v1/defense/interviews', headers: u.auth, payload: { claimIds: ['00000000-0000-4000-8000-000000000000'] } })
    expect(s.statusCode).toBe(402)
  })

  it('no resume: empty claims', async () => {
    const u = await signup(app)
    await app.deps.db.insert(subscriptions).values({ userId: u.user.id, tier: 'Pro', status: 'active' })
    const r = (await app.inject({ method: 'GET', url: '/api/v1/defense/claims', headers: u.auth })).json()
    expect(r).toMatchObject({ resume: null, claims: [] })
  })

  it('defend claims: targeted questions, then statuses update with verified evidence only', async () => {
    const u = await signup(app)
    await app.deps.db.insert(subscriptions).values({ userId: u.user.id, tier: 'Pro', status: 'active' })
    await upload(u.auth)
    const list = (await app.inject({ method: 'GET', url: '/api/v1/defense/claims', headers: u.auth })).json()
    expect(list.claims).toHaveLength(9)
    expect(list.summary).toMatchObject({ unassessed: 9, demonstrated: 0 })
    // Listing again does not duplicate.
    expect((await app.inject({ method: 'GET', url: '/api/v1/defense/claims', headers: u.auth })).json().claims).toHaveLength(9)
    const picked = list.claims.slice(0, 2)

    const other = await signup(app)
    await app.deps.db.insert(subscriptions).values({ userId: other.user.id, tier: 'Pro', status: 'active' })
    expect((await app.inject({ method: 'POST', url: '/api/v1/defense/interviews', headers: other.auth, payload: { claimIds: [picked[0].id] } })).statusCode).toBe(400)

    const c = await app.inject({ method: 'POST', url: '/api/v1/defense/interviews', headers: u.auth, payload: { claimIds: picked.map((p: { id: string }) => p.id), mode: 'text', durationMinutes: 10 } })
    expect(c.statusCode).toBe(201)
    const id = c.json().interview.id
    expect(c.json().interview.type).toBe('Resume Defense')
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/start`, headers: u.auth })
    const startCall = llm.calls.find((x) => x.task === 'interview_start')!
    expect(startCall.user).toContain('<claims>')
    expect(startCall.user).toContain(picked[0].text)
    expect(startCall.user).not.toContain(`] ${list.claims[5].text} (angles`)
    const answer = 'I designed the schema myself and chose PostgreSQL because orders needed transactions and joins.'
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/answer`, headers: u.auth, payload: { answer } })
    const fin = await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/finish`, headers: u.auth })
    expect(fin.statusCode).toBe(200)

    const after = (await app.inject({ method: 'GET', url: '/api/v1/defense/claims', headers: u.auth })).json()
    const a0 = after.claims.find((x: { id: string }) => x.id === picked[0].id)
    const a1 = after.claims.find((x: { id: string }) => x.id === picked[1].id)
    expect(a0).toMatchObject({ status: 'demonstrated', angles: ['implementation', 'trade-offs'], evidenceQuote: answer.slice(0, 40).trim() })
    expect(a0.lastAssessedAt).toBeTruthy()
    expect(a1).toMatchObject({ status: 'partial', evidenceQuote: null })
    expect(after.summary).toMatchObject({ demonstrated: 1, partial: 1, unassessed: 7 })
  })
})
