import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { eq } from 'drizzle-orm'
import { makeApp, multipartBody, signup } from './helpers.js'
import { aiUsageEvents, users } from '../src/db/schema.js'
import { purgeDeletedAccounts } from '../src/modules/account.js'

let app: FastifyInstance
beforeAll(async () => { app = await makeApp() })
afterAll(async () => { await app.close() })

describe('health, CORS and headers', () => {
  it('reports health with security headers and CORS for the web origin', async () => {
    const res = await app.inject({ method: 'GET', url: '/health', headers: { origin: 'http://localhost:5173' } })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toMatchObject({ ok: true, db: 'pglite', ai: 'not_configured' })
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(res.headers['access-control-allow-credentials']).toBe('true')
    const evil = await app.inject({ method: 'GET', url: '/health', headers: { origin: 'https://evil.example' } })
    expect(evil.headers['access-control-allow-origin']).toBeUndefined()
    expect((await app.inject({ method: 'GET', url: '/api/v1/nope' })).json().error.code).toBe('not_found')
  })
})

describe('billing', () => {
  it('serves plans and returns 501 for checkout', async () => {
    const plans = (await app.inject({ method: 'GET', url: '/api/v1/billing/plans' })).json()
    expect(plans.entitlements.Free.interviewsPerMonth).toBe(3)
    expect(plans.rules.shortSessionMinutes).toBe(5)
    const u = await signup(app)
    const co = await app.inject({ method: 'POST', url: '/api/v1/billing/checkout', headers: u.auth, payload: { product: 'proMonthly' } })
    expect(co.statusCode).toBe(501)
    expect(co.json().error.code).toBe('payments_not_configured')
  })
})

describe('privacy', () => {
  it('exports data, deletes resumes, soft-deletes the account with a grace period, restores on login, purges after 14 days', async () => {
    const u = await signup(app)
    const m = multipartBody('r.txt', readFileSync(new URL('./fixtures/resume.txt', import.meta.url)), 'text/plain')
    await app.inject({ method: 'POST', url: '/api/v1/resumes', headers: { ...u.auth, ...m.headers }, payload: m.payload })
    const exp = await app.inject({ method: 'GET', url: '/api/v1/privacy/export', headers: u.auth })
    expect(exp.statusCode).toBe(200)
    expect(exp.json().user.email).toBe(u.email)
    expect(exp.json().resumes).toHaveLength(1)
    expect(exp.json().resumes[0].storageKey).toBeUndefined()
    expect(exp.json().user.passwordHash).toBeUndefined()
    expect((await app.inject({ method: 'DELETE', url: '/api/v1/privacy/resumes', headers: u.auth })).json().deleted).toBe(1)
    expect((await app.inject({ method: 'DELETE', url: '/api/v1/privacy/transcripts', headers: u.auth })).statusCode).toBe(200)

    expect((await app.inject({ method: 'DELETE', url: '/api/v1/privacy/account', headers: u.auth, payload: { password: 'wrong' } })).statusCode).toBe(401)
    const del = await app.inject({ method: 'DELETE', url: '/api/v1/privacy/account', headers: u.auth, payload: { password: u.password } })
    expect(del.statusCode).toBe(200)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: u.auth })).statusCode).toBe(401)
    const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: u.email, password: u.password } })
    expect(login.json().accountRestored).toBe(true)

    await app.inject({ method: 'DELETE', url: '/api/v1/privacy/account', headers: { authorization: `Bearer ${login.json().token}` }, payload: { password: u.password } })
    expect(await purgeDeletedAccounts(app.deps.db, app.deps.storage)).toBe(0)
    expect(await purgeDeletedAccounts(app.deps.db, app.deps.storage, new Date(Date.now() + 15 * 86400_000))).toBe(1)
    expect(await app.deps.db.select().from(users).where(eq(users.id, u.user.id))).toHaveLength(0)
  })
})

describe('admin', () => {
  it('requires the admin role; supports question review CRUD and AI usage summary', async () => {
    const u = await signup(app)
    expect((await app.inject({ method: 'GET', url: '/api/v1/admin/questions', headers: u.auth })).statusCode).toBe(403)
    await app.deps.db.update(users).set({ role: 'admin' }).where(eq(users.id, u.user.id))
    const approved = (await app.inject({ method: 'GET', url: '/api/v1/admin/questions?status=approved', headers: u.auth })).json().questions
    expect(approved.length).toBeGreaterThanOrEqual(40)
    const created = await app.inject({ method: 'POST', url: '/api/v1/admin/questions', headers: u.auth, payload: { text: 'What is a covering index and when does it help?', type: 'Subject', subject: 'DBMS', competency: 'Indexing', topic: 'Covering index', difficulty: 'hard' } })
    expect(created.statusCode).toBe(201)
    const q = created.json().question
    expect(q.status).toBe('draft')
    for (const status of ['in_review', 'approved', 'retired']) {
      const r = await app.inject({ method: 'PATCH', url: `/api/v1/admin/questions/${q.id}`, headers: u.auth, payload: { status } })
      expect(r.json().question.status).toBe(status)
    }
    expect((await app.inject({ method: 'DELETE', url: `/api/v1/admin/questions/${q.id}`, headers: u.auth })).statusCode).toBe(204)

    await app.deps.db.insert(aiUsageEvents).values([
      { userId: u.user.id, task: 'evaluate', model: 'claude-opus-5-5', inputTokens: 1000, outputTokens: 500, estCostUsd: 0.014, latencyMs: 900, ok: true },
      { userId: u.user.id, task: 'interview_turn', model: 'llama-3.3-70b-versatile', inputTokens: 800, outputTokens: 100, estCostUsd: 0, latencyMs: 300, ok: false },
    ])
    const sum = (await app.inject({ method: 'GET', url: '/api/v1/admin/ai-usage/summary?days=7', headers: u.auth })).json()
    expect(sum.totals).toMatchObject({ calls: 2, failures: 1, inputTokens: 1800, outputTokens: 600 })
    expect(sum.totals.estCostUsd).toBeCloseTo(0.014)
    expect(sum.byTask).toHaveLength(2)
    expect(sum.byDay).toHaveLength(1)
  })
})
