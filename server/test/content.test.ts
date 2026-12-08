import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import type { z } from 'zod'
import { makeApp, multipartBody, signup } from './helpers.js'
import { FakeLLM } from './fakeLLM.js'
import type { LLMRequest, LLMResult } from '../src/ai/provider.js'

/** FakeLLM plus deterministic practice feedback. */
class ContentLLM extends FakeLLM {
  override async generateJSON<S extends z.ZodType>(schema: S, req: LLMRequest): Promise<LLMResult<z.infer<S>>> {
    if ((req.task as string) === 'practice_feedback' || (req.task as string) === 'code_review') {
      this.calls.push(req)
      const out = { score: 42, summary: 'Covers the basics but misses phantoms.', strengths: ['Defines dirty reads'], improvements: ['Name the default level'], complexity: (req.task as string) === 'code_review' ? 'O(1) per op' : null }
      return { data: schema.parse(out), model: 'fake-model', inputTokens: 10, outputTokens: 10 }
    }
    return super.generateJSON(schema, req)
  }
}

const v1 = '/api/v1'

async function runInterview(app: FastifyInstance, auth: Record<string, string>) {
  const id = (await app.inject({ method: 'POST', url: `${v1}/interviews`, headers: auth, payload: { type: 'Subject', durationMinutes: 20, mode: 'text', focusAreas: ['DBMS'] } })).json().interview.id
  await app.inject({ method: 'POST', url: `${v1}/interviews/${id}/start`, headers: auth })
  for (const a of ['Normalization removes redundancy by splitting tables on functional dependencies.', 'Second answer with some detail about keys.', 'Third answer about BCNF and candidate keys.']) {
    await app.inject({ method: 'POST', url: `${v1}/interviews/${id}/answer`, headers: auth, payload: { answer: a } })
  }
  const fin = await app.inject({ method: 'POST', url: `${v1}/interviews/${id}/finish`, headers: auth })
  expect(fin.statusCode).toBe(200)
  return { id, report: fin.json().report }
}

describe('question bank', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = await makeApp({ llm: new ContentLLM() }) })
  afterAll(async () => { await app.close() })

  it('requires auth, lists seeded practice questions with filters and a zero summary for a new user', async () => {
    expect((await app.inject({ method: 'GET', url: `${v1}/questions` })).statusCode).toBe(401)
    const u = await signup(app)
    const all = (await app.inject({ method: 'GET', url: `${v1}/questions`, headers: u.auth })).json()
    expect(all.questions.find((q: { slug: string }) => q.slug === 'lru-cache')).toMatchObject({ type: 'Coding', subject: 'DSA', status: 'new', bookmarkId: null })
    expect(all.summary.attempted).toBe(0)
    expect(all.summary.weak).toBe(0)
    expect(all.subjects).toContain('DBMS')
    const dbms = (await app.inject({ method: 'GET', url: `${v1}/questions?subject=DBMS&difficulty=medium&type=Conceptual`, headers: u.auth })).json().questions
    expect(dbms.length).toBeGreaterThan(0)
    expect(dbms.every((q: { subject: string; difficulty: string; type: string }) => q.subject === 'DBMS' && q.difficulty === 'medium' && q.type === 'Conceptual')).toBe(true)
    const search = (await app.inject({ method: 'GET', url: `${v1}/questions?q=deadlock`, headers: u.auth })).json().questions
    expect(search.some((q: { slug: string }) => q.slug === 'deadlock-conditions')).toBe(true)
    expect((await app.inject({ method: 'GET', url: `${v1}/questions?difficulty=impossible`, headers: u.auth })).statusCode).toBe(400)
  })

  it('detail by slug, 404 for unknown, coding problem has sample cases', async () => {
    const u = await signup(app)
    const d = (await app.inject({ method: 'GET', url: `${v1}/questions/lru-cache`, headers: u.auth })).json().question
    expect(d.problem.samples).toHaveLength(4)
    expect((await app.inject({ method: 'GET', url: `${v1}/questions/idx-orders`, headers: u.auth })).json().question.problem.kind).toBe('sql')
    expect((await app.inject({ method: 'GET', url: `${v1}/questions/no-such-question`, headers: u.auth })).statusCode).toBe(404)
  })

  it('records attempts, LLM feedback marks weak, statuses filter per user', async () => {
    const u = await signup(app)
    const other = await signup(app)
    const res = await app.inject({ method: 'POST', url: `${v1}/questions/isolation-levels/attempts`, headers: u.auth, payload: { answer: 'Read committed prevents dirty reads; serializable prevents everything.' } })
    expect(res.statusCode).toBe(201)
    const att = res.json().attempt
    expect(att.score).toBeNull()
    const fb = await app.inject({ method: 'POST', url: `${v1}/questions/isolation-levels/attempts/${att.id}/feedback`, headers: u.auth })
    expect(fb.statusCode).toBe(200)
    expect(fb.json().attempt.feedback.summary).toMatch(/phantoms/)
    // other user cannot request feedback on u's attempt
    expect((await app.inject({ method: 'POST', url: `${v1}/questions/isolation-levels/attempts/${att.id}/feedback`, headers: other.auth })).statusCode).toBe(404)
    const weak = (await app.inject({ method: 'GET', url: `${v1}/questions?status=weak`, headers: u.auth })).json()
    expect(weak.questions.map((q: { slug: string }) => q.slug)).toEqual(['isolation-levels'])
    expect(weak.summary).toMatchObject({ attempted: 1, weak: 1 })
    expect((await app.inject({ method: 'GET', url: `${v1}/questions?status=attempted`, headers: other.auth })).json().questions).toHaveLength(0)
    // code submission review
    const code = (await app.inject({ method: 'POST', url: `${v1}/questions/lru-cache/attempts`, headers: u.auth, payload: { answer: 'class LRUCache {}', language: 'javascript' } })).json().attempt
    const cr = (await app.inject({ method: 'POST', url: `${v1}/questions/lru-cache/attempts/${code.id}/feedback`, headers: u.auth })).json().attempt
    expect(cr.feedback.complexity).toBe('O(1) per op')
  })

  it('recommended uses open knowledge gaps from a report', async () => {
    const u = await signup(app)
    expect((await app.inject({ method: 'GET', url: `${v1}/questions/recommended`, headers: u.auth })).json().questions).toHaveLength(0)
    await runInterview(app, u.auth) // FakeLLM reports a "BCNF / Database design" gap
    const rec = (await app.inject({ method: 'GET', url: `${v1}/questions/recommended`, headers: u.auth })).json()
    expect(rec.gaps).toContain('BCNF')
    expect(rec.questions.length).toBeGreaterThan(0)
    expect(rec.questions.every((q: { gap: boolean }) => q.gap)).toBe(true)
  })
})

describe('AI unavailable', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = await makeApp({ llm: null }) })
  afterAll(async () => { await app.close() })

  it('saves the attempt but feedback returns 503', async () => {
    const u = await signup(app)
    const att = (await app.inject({ method: 'POST', url: `${v1}/questions/tcp-handshake/attempts`, headers: u.auth, payload: { answer: 'Both sides confirm sequence numbers.' } })).json().attempt
    const fb = await app.inject({ method: 'POST', url: `${v1}/questions/tcp-handshake/attempts/${att.id}/feedback`, headers: u.auth })
    expect(fb.statusCode).toBe(503)
    expect(fb.json().error.code).toBe('ai_not_configured')
    const d = (await app.inject({ method: 'GET', url: `${v1}/questions/tcp-handshake`, headers: u.auth })).json().question
    expect(d.status).toBe('attempted')
    expect(d.attemptHistory).toHaveLength(1)
  })
})

describe('library', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = await makeApp() })
  afterAll(async () => { await app.close() })

  it('lists, filters, searches, reads by slug, 404s, and stores helpful feedback', async () => {
    const u = await signup(app)
    const list = (await app.inject({ method: 'GET', url: `${v1}/library/articles`, headers: u.auth })).json()
    expect(list.articles).toHaveLength(15)
    expect(list.references.length).toBeGreaterThan(0)
    const os = (await app.inject({ method: 'GET', url: `${v1}/library/articles?subject=OS`, headers: u.auth })).json().articles
    expect(os.every((a: { subject: string }) => a.subject === 'OS')).toBe(true)
    const s = (await app.inject({ method: 'GET', url: `${v1}/library/articles?q=sentinel`, headers: u.auth })).json().articles
    expect(s[0].slug).toBe('lru-cache')
    const a = (await app.inject({ method: 'GET', url: `${v1}/library/articles/deadlocks`, headers: u.auth })).json().article
    expect(a.body).toContain('Circular wait')
    expect(a.related[0].slug).toBe('deadlock-conditions')
    expect(a).toMatchObject({ helpfulCount: 0, myFeedback: null, bookmarkId: null })
    expect((await app.inject({ method: 'GET', url: `${v1}/library/articles/nope`, headers: u.auth })).statusCode).toBe(404)
    const fb = (await app.inject({ method: 'POST', url: `${v1}/library/articles/deadlocks/feedback`, headers: u.auth, payload: { helpful: true } })).json()
    expect(fb).toEqual({ myFeedback: true, helpfulCount: 1 })
    // idempotent per user; flips on change
    expect((await app.inject({ method: 'POST', url: `${v1}/library/articles/deadlocks/feedback`, headers: u.auth, payload: { helpful: false } })).json().helpfulCount).toBe(0)
  })
})

describe('notifications and bookmarks', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = await makeApp({ llm: new ContentLLM() }) })
  afterAll(async () => { await app.close() })

  it('a new user has no notifications or bookmarks', async () => {
    const u = await signup(app)
    expect((await app.inject({ method: 'GET', url: `${v1}/notifications`, headers: u.auth })).json()).toEqual({ notifications: [], unread: 0 })
    expect((await app.inject({ method: 'GET', url: `${v1}/bookmarks`, headers: u.auth })).json()).toEqual({ bookmarks: [] })
  })

  it('emits report_ready and learning_tasks on report completion; read and read-all; isolated per user', async () => {
    const a = await signup(app)
    const b = await signup(app)
    const { id } = await runInterview(app, a.auth)
    const list = (await app.inject({ method: 'GET', url: `${v1}/notifications`, headers: a.auth })).json()
    expect(list.unread).toBe(2)
    expect(list.notifications.map((n: { type: string }) => n.type).sort()).toEqual(['learning_tasks', 'report_ready'])
    expect(list.notifications[0].link).toBe(`/app/interviews/${id}/report`)
    // B sees nothing and cannot mark A's notification read
    expect((await app.inject({ method: 'GET', url: `${v1}/notifications/unread-count`, headers: b.auth })).json().unread).toBe(0)
    expect((await app.inject({ method: 'POST', url: `${v1}/notifications/${list.notifications[0].id}/read`, headers: b.auth })).statusCode).toBe(404)
    const r = (await app.inject({ method: 'POST', url: `${v1}/notifications/${list.notifications[0].id}/read`, headers: a.auth })).json()
    expect(r.unread).toBe(1)
    await app.inject({ method: 'POST', url: `${v1}/notifications/read-all`, headers: a.auth })
    expect((await app.inject({ method: 'GET', url: `${v1}/notifications/unread-count`, headers: a.auth })).json().unread).toBe(0)
  })

  it('emits resume_parsed on upload', async () => {
    const u = await signup(app)
    const text = 'Asha Rao\nasha@example.com\n\nSkills\nJava, SQL, React\n\nProjects\nCanteen app\n- Built a Spring Boot API serving 2,000 students\n\nEducation\nB.Tech CSE 2026'
    const mp = multipartBody('resume.txt', Buffer.from(text), 'text/plain')
    expect((await app.inject({ method: 'POST', url: `${v1}/resumes`, headers: { ...u.auth, ...mp.headers }, payload: mp.payload })).statusCode).toBe(201)
    const n = (await app.inject({ method: 'GET', url: `${v1}/notifications`, headers: u.auth })).json().notifications
    expect(n[0].type).toBe('resume_parsed')
  })

  it('bookmarks questions, articles and report turns; validates targets; isolates users', async () => {
    const a = await signup(app)
    const b = await signup(app)
    const q = (await app.inject({ method: 'GET', url: `${v1}/questions/lru-cache`, headers: a.auth })).json().question
    const art = (await app.inject({ method: 'GET', url: `${v1}/library/articles/deadlocks`, headers: a.auth })).json().article
    const { id: ivId } = await runInterview(app, a.auth)
    const turnId = (await app.inject({ method: 'GET', url: `${v1}/interviews/${ivId}`, headers: a.auth })).json().turns[0].id

    const mk = (auth: Record<string, string>, payload: object) => app.inject({ method: 'POST', url: `${v1}/bookmarks`, headers: auth, payload })
    expect((await mk(a.auth, { kind: 'question', targetId: q.id, note: 'Redo with sentinels' })).statusCode).toBe(201)
    expect((await mk(a.auth, { kind: 'article', targetId: art.id })).statusCode).toBe(201)
    expect((await mk(a.auth, { kind: 'turn', targetId: turnId })).statusCode).toBe(201)
    // upsert, not duplicate
    expect((await mk(a.auth, { kind: 'question', targetId: q.id, note: 'Updated' })).statusCode).toBe(201)
    // B cannot bookmark A's turn; bad ids 404/400
    expect((await mk(b.auth, { kind: 'turn', targetId: turnId })).statusCode).toBe(404)
    expect((await mk(a.auth, { kind: 'article', targetId: '00000000-0000-4000-8000-000000000000' })).statusCode).toBe(404)
    expect((await mk(a.auth, { kind: 'video', targetId: q.id })).statusCode).toBe(400)

    const list = (await app.inject({ method: 'GET', url: `${v1}/bookmarks`, headers: a.auth })).json().bookmarks
    expect(list).toHaveLength(3)
    const qb = list.find((x: { kind: string }) => x.kind === 'question')
    expect(qb.note).toBe('Updated')
    expect(qb.target.link).toBe('/app/practice/code/lru-cache')
    expect(list.find((x: { kind: string }) => x.kind === 'turn').target.link).toBe(`/app/interviews/${ivId}/report`)
    expect((await app.inject({ method: 'GET', url: `${v1}/bookmarks?kind=turn`, headers: a.auth })).json().bookmarks).toHaveLength(1)
    expect((await app.inject({ method: 'GET', url: `${v1}/questions?status=bookmarked`, headers: a.auth })).json().questions).toHaveLength(1)

    expect((await app.inject({ method: 'GET', url: `${v1}/bookmarks`, headers: b.auth })).json().bookmarks).toHaveLength(0)
    expect((await app.inject({ method: 'DELETE', url: `${v1}/bookmarks/${qb.id}`, headers: b.auth })).statusCode).toBe(404)
    expect((await app.inject({ method: 'DELETE', url: `${v1}/bookmarks/${qb.id}`, headers: a.auth })).statusCode).toBe(204)
    expect((await app.inject({ method: 'GET', url: `${v1}/bookmarks`, headers: a.auth })).json().bookmarks).toHaveLength(2)
  })
})
