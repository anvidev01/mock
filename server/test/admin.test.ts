import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { eq } from 'drizzle-orm'
import { makeApp, signup } from './helpers.js'
import { aiUsageEvents, interviews, questions, reports, users } from '../src/db/schema.js'
import { percentile, summarizeUsage, type UsageRow } from '../src/modules/admin.js'

describe('usage summary math', () => {
  it('computes totals, per-feature, per-day, p50/p95 and error rate', () => {
    const now = new Date('2026-12-08T12:00:00Z')
    const yday = new Date('2026-12-07T09:00:00Z')
    const row = (task: string, latencyMs: number, ok = true, createdAt = now, cost = 0.01): UsageRow =>
      ({ task, model: 'm', inputTokens: 100, outputTokens: 20, estCostUsd: cost, latencyMs, ok, createdAt })
    const rows = [
      ...Array.from({ length: 19 }, (_, i) => row('interview_turn', (i + 1) * 100)),
      row('interview_turn', 5000, false, yday, 0),
      row('evaluate', 3000, true, yday, 0.05),
    ]
    const s = summarizeUsage(rows, 3, now)
    expect(s.totals).toMatchObject({ calls: 21, errors: 1, inputTokens: 2100, outputTokens: 420 })
    expect(s.totals.errorRate).toBeCloseTo(1 / 21)
    expect(s.totals.estCostUsd).toBeCloseTo(0.24)
    expect(s.totals.avgCostPerCallUsd).toBeCloseTo(0.24 / 21)
    const turn = s.byTask.find((t) => t.task === 'interview_turn')!
    expect(turn).toMatchObject({ calls: 20, errors: 1, p50LatencyMs: 1000, p95LatencyMs: 1900 })
    expect(turn.errorRate).toBeCloseTo(0.05)
    expect(s.byDay.map((d) => d.day)).toEqual(['2026-12-06', '2026-12-07', '2026-12-08'])
    expect(s.byDay.map((d) => d.calls)).toEqual([0, 2, 19])
    expect(percentile([], 95)).toBe(0)
    expect(percentile([7], 50)).toBe(7)
  })
})

describe('admin console API', () => {
  let app: FastifyInstance
  let admin: Awaited<ReturnType<typeof signup>>
  let normal: Awaited<ReturnType<typeof signup>>
  beforeAll(async () => {
    app = await makeApp()
    admin = await signup(app)
    normal = await signup(app)
    await app.deps.db.update(users).set({ role: 'admin' }).where(eq(users.id, admin.user.id))
  })
  afterAll(async () => { await app.close() })

  it('403 for normal users on every admin endpoint', async () => {
    for (const url of ['/admin/overview', '/admin/users', `/admin/users/${normal.user.id}`, '/admin/rubrics', '/admin/content', '/admin/ai-usage']) {
      const r = await app.inject({ method: 'GET', url: `/api/v1${url}`, headers: normal.auth })
      expect(r.statusCode, url).toBe(403)
    }
  })

  it('overview counts are real', async () => {
    const db = app.deps.db
    const [iv] = await db.insert(interviews).values({ userId: normal.user.id, type: 'HR', difficulty: 'easy', durationMinutes: 10, mode: 'text', focusAreas: [], excludedQuestionIds: [], maxQuestions: 3 }).returning()
    await db.insert(interviews).values({ userId: admin.user.id, type: 'HR', difficulty: 'easy', durationMinutes: 10, mode: 'text', focusAreas: [], excludedQuestionIds: [], maxQuestions: 3 })
    await db.insert(reports).values({ userId: normal.user.id, interviewId: iv.id, type: 'HR', overall: 70, dimensions: [], answerFeedback: [], summary: 's', missingConcepts: [], model: 'm' })
    await db.insert(aiUsageEvents).values([
      { userId: normal.user.id, task: 'evaluate', model: 'm', inputTokens: 1, outputTokens: 1, estCostUsd: 0, latencyMs: 10, ok: false },
      { userId: normal.user.id, task: 'evaluate', model: 'm', inputTokens: 1, outputTokens: 1, estCostUsd: 0, latencyMs: 10, ok: true },
    ])
    const [q] = await db.select().from(questions).limit(1)
    await db.update(questions).set({ status: 'in_review' }).where(eq(questions.id, q.id))
    const o = (await app.inject({ method: 'GET', url: '/api/v1/admin/overview', headers: admin.auth })).json()
    expect(o).toMatchObject({ users: 2, signups7d: 2, interviews: 2, reports: 1, aiCalls30d: 2, aiFailures30d: 1, reviewQueue: 1 })
    expect(o.interviewsPerDay).toHaveLength(14)
    expect(o.interviewsPerDay[13].count).toBe(2)

    const usage = (await app.inject({ method: 'GET', url: '/api/v1/admin/ai-usage?days=7', headers: admin.auth })).json()
    expect(usage.totals).toMatchObject({ calls: 2, errors: 1, errorRate: 0.5 })
  })

  it('users list, search and detail (no transcripts)', async () => {
    const list = (await app.inject({ method: 'GET', url: `/api/v1/admin/users?q=${encodeURIComponent(normal.email.slice(0, 8))}`, headers: admin.auth })).json()
    expect(list.users.map((u: { id: string }) => u.id)).toContain(normal.user.id)
    const d = (await app.inject({ method: 'GET', url: `/api/v1/admin/users/${normal.user.id}`, headers: admin.auth })).json()
    expect(d.user).toMatchObject({ email: normal.email, tier: 'Free' })
    expect(d.usage.interviews.limit).toBe(3)
    expect(JSON.stringify(d)).not.toMatch(/answer|transcript/i)
  })

  it('question review workflow with comments', async () => {
    const [q] = await app.deps.db.insert(questions).values({ text: `Review me ${Date.now()}`, type: 'HR', subject: 'HR', competency: 'c', topic: 't', difficulty: 'easy', status: 'draft' }).returning()
    const bad = await app.inject({ method: 'POST', url: `/api/v1/admin/questions/${q.id}/review`, headers: admin.auth, payload: { status: 'approved', comment: 'skip review' } })
    expect(bad.statusCode).toBe(409)
    expect((await app.inject({ method: 'POST', url: `/api/v1/admin/questions/${q.id}/review`, headers: admin.auth, payload: { status: 'in_review', comment: 'Ready for review' } })).statusCode).toBe(200)
    const ok = await app.inject({ method: 'POST', url: `/api/v1/admin/questions/${q.id}/review`, headers: admin.auth, payload: { status: 'approved', comment: 'Clear and fair' } })
    expect(ok.json().question.status).toBe('approved')
    const h = (await app.inject({ method: 'GET', url: `/api/v1/admin/questions/${q.id}/reviews`, headers: admin.auth })).json()
    expect(h.reviews.map((r: { toStatus: string }) => r.toStatus)).toEqual(['approved', 'in_review'])
    expect((await app.inject({ method: 'POST', url: `/api/v1/admin/questions/${q.id}/review`, headers: normal.auth, payload: { status: 'retired', comment: 'nope nope' } })).statusCode).toBe(403)
  })

  it('rubrics come from the server rubric source; content tolerates the library', async () => {
    const r = (await app.inject({ method: 'GET', url: '/api/v1/admin/rubrics', headers: admin.auth })).json()
    expect(r.dimensions).toHaveLength(11)
    expect(r.types.find((t: { type: string }) => t.type === 'Resume Defense').weights.ownership).toBe(20)
    const c = await app.inject({ method: 'GET', url: '/api/v1/admin/content', headers: admin.auth })
    expect(c.statusCode).toBe(200)
    expect(Array.isArray(c.json().articles)).toBe(true)
  })
})
