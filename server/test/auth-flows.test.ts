import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { eq } from 'drizzle-orm'
import { buildApp } from '../src/app.js'
import { createDb } from '../src/db/client.js'
import { MemoryStorage } from '../src/storage/index.js'
import { devOutbox } from '../src/mail/index.js'
import { authTokens } from '../src/db/schema-auth.js'
import { safeNext } from '../src/modules/auth-google.js'
import type { Config } from '../src/config.js'

const CLIENT_ID = 'test-client.apps.googleusercontent.com'
let app: FastifyInstance
let dbh: Awaited<ReturnType<typeof createDb>>

const baseConfig = (config: Partial<Config> = {}): Partial<Config> => ({
  logger: false, authRateLimit: 1000, adminEmails: ['boss@example.com'], webOrigin: 'http://web.test',
  googleClientId: CLIENT_ID, googleClientSecret: 'secret', googleRedirectUri: 'http://api.test/api/v1/auth/google/callback', ...config,
})
async function make(config: Partial<Config> = {}, db?: Awaited<ReturnType<typeof createDb>>['db']) {
  return buildApp({ db: db ?? dbh.db, storage: new MemoryStorage(), llm: null, config: baseConfig(config) })
}
beforeAll(async () => { dbh = await createDb({ pgliteDir: 'memory' }); app = await make() })
afterAll(async () => { await app.close(); await dbh.close() })
afterEach(() => { vi.unstubAllGlobals() })

const post = (url: string, payload: object, headers: Record<string, string> = {}) => app.inject({ method: 'POST', url: `/api/v1${url}`, payload, headers })
const lastLink = (to: string, path: string) => {
  const m = [...devOutbox].reverse().find((x) => x.to === to && x.text.includes(path))
  return m ? new URL(m.text.match(/https?:\/\/\S+/)![0]) : null
}
async function signup(email: string, password = 'correct horse battery') {
  const r = await post('/auth/signup', { email, password })
  expect(r.statusCode).toBe(201)
  return { auth: { authorization: `Bearer ${r.json().token}` }, password }
}

describe('forgot / reset password', () => {
  it('does not reveal whether an email exists', async () => {
    await signup('exists@example.com')
    const before = devOutbox.length
    const a = await post('/auth/forgot', { email: 'exists@example.com' })
    const b = await post('/auth/forgot', { email: 'nobody@example.com' })
    expect(a.statusCode).toBe(200); expect(b.statusCode).toBe(200)
    expect(a.json()).toEqual(b.json())
    expect(devOutbox.length).toBe(before + 1)
  })

  it('resets with a single-use token and revokes all sessions', async () => {
    const u = await signup('reset@example.com')
    await post('/auth/forgot', { email: 'reset@example.com' })
    const token = lastLink('reset@example.com', '/reset-password')!.searchParams.get('token')!
    expect((await post('/auth/reset', { token, password: 'reset@example.com' })).json().error.code).toBe('weak_password')
    expect((await post('/auth/reset', { token, password: 'short' })).statusCode).toBe(400)
    const ok = await post('/auth/reset', { token, password: 'a-new-password' })
    expect(ok.statusCode).toBe(200)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: u.auth })).statusCode).toBe(401)
    expect((await post('/auth/reset', { token, password: 'another-password' })).json().error.code).toBe('invalid_token')
    expect((await post('/auth/login', { email: 'reset@example.com', password: u.password })).statusCode).toBe(401)
    const login = await post('/auth/login', { email: 'reset@example.com', password: 'a-new-password' })
    expect(login.statusCode).toBe(200)
    expect(login.json().emailVerified).toBe(true)
  })

  it('rejects expired tokens and older tokens after a new request', async () => {
    await signup('expire@example.com')
    await post('/auth/forgot', { email: 'expire@example.com' })
    const first = lastLink('expire@example.com', '/reset-password')!.searchParams.get('token')!
    await post('/auth/forgot', { email: 'expire@example.com' })
    const second = lastLink('expire@example.com', '/reset-password')!.searchParams.get('token')!
    expect((await post('/auth/reset', { token: first, password: 'a-new-password' })).statusCode).toBe(400)
    await dbh.db.update(authTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(authTokens.purpose, 'password_reset'))
    expect((await post('/auth/reset', { token: second, password: 'a-new-password' })).json().error.code).toBe('invalid_token')
  })
})

describe('email verification', () => {
  it('sends a link on signup, verifies once, and supports resend', async () => {
    const u = await signup('verify@example.com')
    const me = () => app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: u.auth })
    expect((await me()).json().emailVerified).toBe(false)
    const first = lastLink('verify@example.com', '/verify-email')!.searchParams.get('token')!
    expect((await post('/auth/verify/resend', {}, u.auth)).statusCode).toBe(200)
    const token = lastLink('verify@example.com', '/verify-email')!.searchParams.get('token')!
    expect(token).not.toBe(first)
    expect((await app.inject({ method: 'GET', url: `/api/v1/auth/verify?token=${first}` })).statusCode).toBe(400)
    expect((await app.inject({ method: 'GET', url: `/api/v1/auth/verify?token=${token}` })).statusCode).toBe(200)
    expect((await app.inject({ method: 'GET', url: `/api/v1/auth/verify?token=${token}` })).statusCode).toBe(400)
    expect((await me()).json().emailVerified).toBe(true)
  })
})

describe('admin role and sessions', () => {
  it('grants ADMIN_EMAILS the admin role on login, not only signup', async () => {
    const h = await createDb({ pgliteDir: 'memory' })
    const a1 = await make({ adminEmails: [] }, h.db)
    const r = await a1.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email: 'boss@example.com', password: 'correct horse battery' } })
    expect(r.json().user.role).toBe('user')
    await a1.close()
    const a2 = await make({}, h.db)
    const login = await a2.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email: 'boss@example.com', password: 'correct horse battery' } })
    expect(login.json().user.role).toBe('admin')
    const me = await a2.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${login.json().token}` } })
    expect(me.json().user.role).toBe('admin')
    await a2.close(); await h.close()
  })

  it('signs out of all other devices', async () => {
    const u = await signup('devices@example.com')
    const other = (await post('/auth/login', { email: 'devices@example.com', password: u.password })).json().token
    const r = await post('/auth/sessions/revoke-all', {}, u.auth)
    expect(r.json().revoked).toBe(1)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${other}` } })).statusCode).toBe(401)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: u.auth })).statusCode).toBe(200)
  })
})

describe('open-redirect protection', () => {
  it('accepts only relative paths', () => {
    expect(safeNext('/app/interviews?x=1')).toBe('/app/interviews?x=1')
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'evil.com', '/\tevil', 'javascript:alert(1)', '', 42]) expect(safeNext(bad)).toBeNull()
  })
})

describe('Google OAuth', () => {
  async function start(next = '/app/reports') {
    const r = await app.inject({ method: 'GET', url: `/api/v1/auth/google/start?next=${encodeURIComponent(next)}` })
    expect(r.statusCode).toBe(302)
    const loc = new URL(r.headers.location as string)
    const cookie = r.cookies.find((c) => c.name === 'ml_oauth')!
    return { loc, cookie: cookie.value, state: loc.searchParams.get('state')!, nonce: JSON.parse(Buffer.from(cookie.value, 'base64url').toString()).nonce as string }
  }
  function mockGoogle(claims: Record<string, unknown>) {
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string | URL, init?: RequestInit) => {
      const u = String(url); calls.push(u)
      if (u === 'https://oauth2.googleapis.com/token') {
        const body = new URLSearchParams(String(init?.body))
        expect(body.get('code_verifier')).toBeTruthy()
        expect(body.get('redirect_uri')).toBe('http://api.test/api/v1/auth/google/callback')
        return new Response(JSON.stringify({ id_token: 'fake.jwt.token', access_token: 'x' }), { status: 200 })
      }
      if (u.startsWith('https://oauth2.googleapis.com/tokeninfo')) {
        return new Response(JSON.stringify({ iss: 'https://accounts.google.com', aud: CLIENT_ID, exp: String(Math.floor(Date.now() / 1000) + 600), email_verified: 'true', ...claims }), { status: 200 })
      }
      return new Response('nope', { status: 404 })
    }))
    return calls
  }
  const callback = (s: { state: string; cookie: string }, state = s.state) =>
    app.inject({ method: 'GET', url: `/api/v1/auth/google/callback?code=abc&state=${state}`, cookies: { ml_oauth: s.cookie } })

  it('exposes providers and builds a PKCE authorization URL', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/providers' })).json().google).toBe(true)
    const s = await start()
    expect(s.loc.origin + s.loc.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    expect(s.loc.searchParams.get('client_id')).toBe(CLIENT_ID)
    expect(s.loc.searchParams.get('redirect_uri')).toBe('http://api.test/api/v1/auth/google/callback')
    expect(s.loc.searchParams.get('code_challenge_method')).toBe('S256')
    expect(s.state.length).toBeGreaterThan(20)
  })

  it('rejects a state mismatch, denied consent and a nonce mismatch', async () => {
    const calls = mockGoogle({ sub: 'g-1', email: 'x@gmail.com' })
    const s = await start()
    const r = await callback(s, 'wrong-state')
    expect(r.headers.location).toBe('http://web.test/login?error=oauth_state')
    expect(calls).toHaveLength(0)
    const denied = await app.inject({ method: 'GET', url: '/api/v1/auth/google/callback?error=access_denied' })
    expect(denied.headers.location).toBe('http://web.test/login?error=google_denied')
    const s2 = await start()
    mockGoogle({ sub: 'g-1', email: 'x@gmail.com', nonce: 'other' })
    expect((await callback(s2)).headers.location).toBe('http://web.test/login?error=oauth_state')
  })

  it('rejects wrong audience and unverified email', async () => {
    let s = await start()
    mockGoogle({ sub: 'g-2', email: 'y@gmail.com', nonce: s.nonce, aud: 'someone-else' })
    expect((await callback(s)).headers.location).toBe('http://web.test/login?error=google_failed')
    s = await start()
    mockGoogle({ sub: 'g-2', email: 'y@gmail.com', nonce: s.nonce, email_verified: 'false' })
    expect((await callback(s)).headers.location).toBe('http://web.test/login?error=google_email_unverified')
  })

  it('creates a new verified user and sends them to onboarding; ADMIN_EMAILS applies', async () => {
    const s = await start()
    mockGoogle({ sub: 'g-new', email: 'Boss@Example.com', nonce: s.nonce, name: 'The Boss' })
    const r = await callback(s)
    expect(r.headers.location).toBe('http://web.test/onboarding')
    const session = r.cookies.find((c) => c.name === 'ml_session')!
    const me = (await app.inject({ method: 'GET', url: '/api/v1/auth/me', cookies: { ml_session: session.value } })).json()
    expect(me.user).toMatchObject({ email: 'boss@example.com', role: 'admin' })
    expect(me.emailVerified).toBe(true)
    expect(me.profile.fullName).toBe('The Boss')
  })

  it('links to an existing account by verified email and honours a safe next', async () => {
    await signup('linkme@example.com')
    const s = await start('/app/reports')
    mockGoogle({ sub: 'g-link', email: 'linkme@example.com', nonce: s.nonce })
    const r = await callback(s)
    expect(r.headers.location).toBe('http://web.test/app/reports')
    const me = (await app.inject({ method: 'GET', url: '/api/v1/auth/me', cookies: { ml_session: r.cookies.find((c) => c.name === 'ml_session')!.value } })).json()
    expect(me.user.email).toBe('linkme@example.com')
    // Second login with the same Google subject reaches the same user even if the Google email changed.
    const s2 = await start('//evil.com')
    mockGoogle({ sub: 'g-link', email: 'renamed@example.com', nonce: s2.nonce })
    const r2 = await callback(s2)
    expect(r2.headers.location).toBe('http://web.test/app')
    const me2 = (await app.inject({ method: 'GET', url: '/api/v1/auth/me', cookies: { ml_session: r2.cookies.find((c) => c.name === 'ml_session')!.value } })).json()
    expect(me2.user.id).toBe(me.user.id)
  })

  it('hides Google when not configured', async () => {
    const a = await make({ googleClientId: undefined, googleClientSecret: undefined })
    expect((await a.inject({ method: 'GET', url: '/api/v1/auth/providers' })).json().google).toBe(false)
    expect((await a.inject({ method: 'GET', url: '/api/v1/auth/google/start' })).headers.location).toBe('http://web.test/login?error=google_not_configured')
    await a.close()
  })
})
