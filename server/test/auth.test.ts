import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { makeApp, signup } from './helpers.js'

let app: FastifyInstance
beforeAll(async () => { app = await makeApp() })
afterAll(async () => { await app.close() })

describe('auth', () => {
  it('signs up, sets an httpOnly cookie and returns a bearer token', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email: 'A@Example.com', password: 'longenough1' } })
    expect(res.statusCode).toBe(201)
    const cookie = res.cookies.find((c) => c.name === 'ml_session')!
    expect(cookie.httpOnly).toBe(true)
    expect(cookie.sameSite).toBe('Lax')
    expect(res.json().user.email).toBe('a@example.com')
    const me = await app.inject({ method: 'GET', url: '/api/v1/auth/me', cookies: { ml_session: cookie.value } })
    expect(me.statusCode).toBe(200)
    expect(me.json().profile.preferences.recordingDefault).toBe('off')
  })

  it('rejects duplicate email, short password, bad password and unknown email', async () => {
    const dup = await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email: 'a@example.com', password: 'longenough1' } })
    expect(dup.statusCode).toBe(409)
    const short = await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email: 'b@example.com', password: 'short' } })
    expect(short.statusCode).toBe(400)
    expect(short.json().error.code).toBe('validation_error')
    const bad = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'a@example.com', password: 'wrong-password' } })
    expect(bad.statusCode).toBe(401)
    expect(bad.json()).toEqual({ error: { code: 'invalid_credentials', message: 'Email or password is incorrect' } })
    const unknown = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'nobody@example.com', password: 'whatever1' } })
    expect(unknown.statusCode).toBe(401)
  })

  it('requires auth on protected routes', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/auth/me' })
    expect(res.statusCode).toBe(401)
    expect(res.json().error.code).toBe('unauthorized')
    const bogus = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: 'Bearer nope' } })
    expect(bogus.statusCode).toBe(401)
  })

  it('lists sessions and revokes another session', async () => {
    const u = await signup(app)
    const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: u.email, password: u.password } })
    expect(login.statusCode).toBe(200)
    const second = { authorization: `Bearer ${login.json().token}` }
    const list = await app.inject({ method: 'GET', url: '/api/v1/auth/sessions', headers: u.auth })
    const sessions = list.json().sessions as { id: string; current: boolean }[]
    expect(sessions).toHaveLength(2)
    const other = sessions.find((s) => !s.current)!
    const del = await app.inject({ method: 'DELETE', url: `/api/v1/auth/sessions/${other.id}`, headers: u.auth })
    expect(del.statusCode).toBe(204)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: second })).statusCode).toBe(401)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: u.auth })).statusCode).toBe(200)
    // Cannot revoke someone else's session
    const v = await signup(app)
    const vSessions = (await app.inject({ method: 'GET', url: '/api/v1/auth/sessions', headers: v.auth })).json().sessions
    expect((await app.inject({ method: 'DELETE', url: `/api/v1/auth/sessions/${vSessions[0].id}`, headers: u.auth })).statusCode).toBe(404)
  })

  it('changes password, signs out other sessions, and logs out', async () => {
    const u = await signup(app)
    const other = (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: u.email, password: u.password } })).json().token
    const wrong = await app.inject({ method: 'POST', url: '/api/v1/auth/password', headers: u.auth, payload: { currentPassword: 'nope', newPassword: 'brand-new-pass' } })
    expect(wrong.statusCode).toBe(401)
    const ok = await app.inject({ method: 'POST', url: '/api/v1/auth/password', headers: u.auth, payload: { currentPassword: u.password, newPassword: 'brand-new-pass' } })
    expect(ok.statusCode).toBe(200)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${other}` } })).statusCode).toBe(401)
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: u.email, password: 'brand-new-pass' } })).statusCode).toBe(200)
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/logout', headers: u.auth })).statusCode).toBe(204)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: u.auth })).statusCode).toBe(401)
  })

  it('updates the profile', async () => {
    const u = await signup(app)
    const res = await app.inject({ method: 'PATCH', url: '/api/v1/profile', headers: u.auth, payload: { targetRole: 'Backend Engineer (SDE-1)', graduationYear: 2026, experienceLevel: 'student', preferences: { retentionDays: 7 } } })
    expect(res.statusCode).toBe(200)
    expect(res.json().profile).toMatchObject({ targetRole: 'Backend Engineer (SDE-1)', graduationYear: 2026, preferences: { retentionDays: 7, recordingDefault: 'off' } })
  })
})

describe('auth rate limit', () => {
  it('returns 429 after too many login attempts', async () => {
    const { buildApp } = await import('../src/app.js')
    const { createDb } = await import('../src/db/client.js')
    const h = await createDb({ pgliteDir: 'memory' })
    const limited = await buildApp({ db: h.db, llm: null, config: { logger: false, authRateLimit: 2 } })
    const codes = []
    for (let i = 0; i < 3; i++) codes.push((await limited.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'x@example.com', password: 'whatever1' } })).statusCode)
    expect(codes).toEqual([401, 401, 429])
    await limited.close(); await h.close()
  })
})
