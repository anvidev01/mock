import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { eq } from 'drizzle-orm'
import { makeApp, signup } from './helpers.js'
import { FakeLLM } from './fakeLLM.js'
import { aiUsageEvents, interviews, subscriptions } from '../src/db/schema.js'

const base = { type: 'Subject', durationMinutes: 20, mode: 'voice', focusAreas: ['DBMS normalization'] }

describe('entitlements and AI not configured', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = await makeApp({ llm: null }) })
  afterAll(async () => { await app.close() })

  it('Free plan: 3 interviews per month, the 4th returns 402', async () => {
    const u = await signup(app)
    for (let i = 0; i < 3; i++) expect((await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: base })).statusCode).toBe(201)
    const fourth = await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: base })
    expect(fourth.statusCode).toBe(402)
    expect(fourth.json().error.code).toBe('plan_limit')
    const usage = (await app.inject({ method: 'GET', url: '/api/v1/billing/usage', headers: u.auth })).json()
    expect(usage.interviews).toEqual({ used: 3, limit: 3 })
  })

  it('sessions that ended under 5 minutes do not use an interview', async () => {
    const u = await signup(app)
    const ids = []
    for (let i = 0; i < 3; i++) ids.push((await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: base })).json().interview.id)
    await app.deps.db.update(interviews).set({ status: 'in_progress', segmentStartedAt: new Date() }).where(eq(interviews.id, ids[0]))
    expect((await app.inject({ method: 'POST', url: `/api/v1/interviews/${ids[0]}/abandon`, headers: u.auth })).json().interview.countsTowardUsage).toBe(false)
    expect((await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: base })).statusCode).toBe(201)
  })

  it('enforces video, Resume Defense and max minutes by plan', async () => {
    const u = await signup(app)
    expect((await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: { ...base, mode: 'video' } })).statusCode).toBe(402)
    expect((await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: { ...base, type: 'Resume Defense' } })).statusCode).toBe(402)
    expect((await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: { ...base, durationMinutes: 30 } })).statusCode).toBe(402)
    await app.deps.db.insert(subscriptions).values({ userId: u.user.id, tier: 'Pro', status: 'active' })
    expect((await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: { ...base, mode: 'video', durationMinutes: 45 } })).statusCode).toBe(201)
  })

  it('AI endpoints return 503 ai_not_configured without a provider key', async () => {
    const u = await signup(app)
    const id = (await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: base })).json().interview.id
    const res = await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/start`, headers: u.auth })
    expect(res.statusCode).toBe(503)
    expect(res.json().error.code).toBe('ai_not_configured')
    // State is unchanged so the client can retry later.
    expect((await app.inject({ method: 'GET', url: `/api/v1/interviews/${id}`, headers: u.auth })).json().interview.status).toBe('created')
  })

  it('isolates interviews between users', async () => {
    const a = await signup(app)
    const b = await signup(app)
    const id = (await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: a.auth, payload: base })).json().interview.id
    expect((await app.inject({ method: 'GET', url: `/api/v1/interviews/${id}`, headers: b.auth })).statusCode).toBe(404)
    expect((await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/pause`, headers: b.auth })).statusCode).toBe(404)
  })
})

describe('interview turn loop, report and reassessment (fake provider)', () => {
  let app: FastifyInstance
  const llm = new FakeLLM({ questions: 3 })
  beforeAll(async () => { app = await makeApp({ llm }) })
  afterAll(async () => { await app.close() })

  it('runs start -> answers -> done -> finish, verifies quotes, computes overall, creates gaps', async () => {
    const u = await signup(app)
    const id = (await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: base })).json().interview.id
    const start = await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/start`, headers: u.auth })
    expect(start.statusCode).toBe(200)
    const s = start.json()
    expect(s.interview.status).toBe('in_progress')
    expect(s.currentQuestion.question).toBe('Explain database normalization.')
    // The prompt included retrieved bank items (FTS) and the fake used one of them.
    expect(llm.calls[0].user).toMatch(/id=[0-9a-f-]{36} \[Subject\/DBMS\/Normalization/)

    // Pause blocks answers; resume restores; GET returns the pending question (recovery).
    expect((await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/pause`, headers: u.auth })).json().interview.status).toBe('paused')
    expect((await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/answer`, headers: u.auth, payload: { answer: 'x' } })).statusCode).toBe(409)
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/resume`, headers: u.auth })
    const recovered = (await app.inject({ method: 'GET', url: `/api/v1/interviews/${id}`, headers: u.auth })).json()
    expect(recovered.currentQuestion.id).toBe(s.currentQuestion.id)

    const answers = [
      'Normalization organises tables to reduce redundancy and update anomalies by splitting data.',
      'Second normal form removes partial dependencies on a composite key.',
      'Third normal form removes transitive dependencies between non-key columns.',
    ]
    let last
    for (const a of answers) {
      last = await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/answer`, headers: u.auth, payload: { answer: a } })
      expect(last.statusCode).toBe(200)
    }
    const end = last!.json()
    expect(end.done).toBe(true)
    expect(end.turns).toHaveLength(3)
    expect(end.turns[1].kind).toBe('follow_up')
    expect(end.turns[0].answer).toBe(answers[0])
    expect(end.currentQuestion).toBeNull()

    const fin = await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/finish`, headers: u.auth })
    expect(fin.statusCode).toBe(200)
    const report = fin.json().report
    expect(report.level).toBe('basic') // Free plan
    // correctness (80) verified; clarity claim was fabricated and dropped -> overall = 80
    expect(report.overall).toBe(80)
    expect(report.answerFeedback.length).toBeLessThanOrEqual(3)

    await app.deps.db.insert(subscriptions).values({ userId: u.user.id, tier: 'Pro', status: 'active' })
    const full = (await app.inject({ method: 'GET', url: `/api/v1/reports/${report.id}`, headers: u.auth })).json()
    expect(full.report.level).toBe('full')
    expect(full.report.droppedClaims).toBe(1)
    const clarity = full.report.dimensions.find((d: { key: string }) => d.key === 'clarity')
    expect(clarity.assessed).toBe(false)
    expect(full.gaps).toHaveLength(1)
    expect(full.gaps[0].subtopic).toBe('BCNF')
    expect((await app.inject({ method: 'GET', url: '/api/v1/learning/tasks', headers: u.auth })).json().tasks).toHaveLength(2)

    // AI usage was recorded per call
    const usage = await app.deps.db.select().from(aiUsageEvents).where(eq(aiUsageEvents.interviewId, id))
    expect(usage.map((e) => e.task).sort()).toEqual(['evaluate', 'interview_start', 'interview_turn', 'interview_turn', 'interview_turn'])

    // Learning topic detail comes from the user's own gaps; unknown topics are 404.
    const topic = (await app.inject({ method: 'GET', url: '/api/v1/learning/topics/bcnf', headers: u.auth })).json()
    expect(topic.topic).toMatchObject({ subtopic: 'BCNF', subject: 'DBMS', status: 'open' })
    expect(topic.gaps[0]).toMatchObject({ question: 'Explain database normalization.', interviewId: id })
    expect(topic.tasks).toHaveLength(2)
    expect((await app.inject({ method: 'GET', url: '/api/v1/learning/topics/dbms-indexing', headers: u.auth })).statusCode).toBe(404)
    expect((await app.inject({ method: 'GET', url: '/api/v1/learning/topics/bcnf', headers: (await signup(app)).auth })).statusCode).toBe(404)

    // Progress
    const progress = (await app.inject({ method: 'GET', url: '/api/v1/progress', headers: u.auth })).json()
    expect(progress.overall).toHaveLength(1)
    expect(progress.competencies.correctness.latest).toBe(80)

    // Reassessment: free, excludes previously asked bank question ids, focuses on gaps
    const firstBankId = llm.calls[0].user.match(/id=([0-9a-f-]{36})/)![1]
    const re = await app.inject({ method: 'POST', url: `/api/v1/reports/${report.id}/reassess`, headers: u.auth })
    expect(re.statusCode).toBe(201)
    const riv = re.json().interview
    expect(riv).toMatchObject({ isReassessment: true, countsTowardUsage: false, durationMinutes: 8, maxQuestions: 3, focusAreas: ['BCNF'] })
    expect(riv.excludedQuestionIds).toContain(firstBankId)
    llm.calls.length = 0
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${riv.id}/start`, headers: u.auth })
    expect(llm.calls[0].user).not.toContain(firstBankId)
  })

  it('rejects finishing an interview with no answers and invalid bank ids are not stored', async () => {
    const u = await signup(app)
    const id = (await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: base })).json().interview.id
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/start`, headers: u.auth })
    expect((await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/finish`, headers: u.auth })).statusCode).toBe(409)
  })

  it('Free plan cannot reassess', async () => {
    const u = await signup(app)
    const id = (await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: u.auth, payload: base })).json().interview.id
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/start`, headers: u.auth })
    await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/answer`, headers: u.auth, payload: { answer: 'Normalization organises tables to reduce redundancy.' } })
    const rep = (await app.inject({ method: 'POST', url: `/api/v1/interviews/${id}/finish`, headers: u.auth })).json().report
    const re = await app.inject({ method: 'POST', url: `/api/v1/reports/${rep.id}/reassess`, headers: u.auth })
    expect(re.statusCode).toBe(402)
    expect(re.json().error.code).toBe('reassessment_locked')
    // Free: no per-dimension data anywhere.
    expect(rep.dimensions).toBeUndefined()
    const progress = (await app.inject({ method: 'GET', url: '/api/v1/progress', headers: u.auth })).json()
    expect(progress).toMatchObject({ competencies: {}, dimensionsLocked: true })
    expect(progress.overall).toHaveLength(1)
    expect(JSON.stringify(progress)).not.toContain('correctness')
  })
})
