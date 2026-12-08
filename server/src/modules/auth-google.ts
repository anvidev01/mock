import { createHash, randomBytes } from 'node:crypto'
import { hash } from '@node-rs/argon2'
import { and, eq } from 'drizzle-orm'
import type { FastifyInstance, FastifyReply } from 'fastify'
import { auditLog, profiles, users } from '../db/schema.js'
import { oauthAccounts } from '../db/schema-auth.js'
import { newToken, setSessionCookie } from '../lib/auth.js'
import { ARGON, applyAdminRole, createSession, defaultPreferences, markEmailVerified } from './auth.js'

export const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
export const GOOGLE_TOKENINFO_URL = 'https://oauth2.googleapis.com/tokeninfo'
const FLOW_COOKIE = 'ml_oauth'
const FLOW_PATH = '/api/v1/auth/google'

/** Only same-site relative paths ("/x"), never "//host", "/\\host" or absolute URLs. */
export function safeNext(next: unknown): string | null {
  if (typeof next !== 'string' || next.length > 300) return null
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return null
  try {
    const u = new URL(next, 'http://x.invalid')
    if (u.origin !== 'http://x.invalid') return null
  } catch { return null }
  return next
}

const b64url = (b: Buffer) => b.toString('base64url')

class OAuthFail extends Error { constructor(public code: string) { super(code) } }

export async function googleRoutes(app: FastifyInstance) {
  const { db, config } = app.deps
  const enabled = () => !!(config.googleClientId && config.googleClientSecret)
  const limited = { config: { rateLimit: { max: config.authRateLimit * 3, timeWindow: '1 minute' } } }
  const fail = (reply: FastifyReply, code: string) => {
    reply.clearCookie(FLOW_COOKIE, { path: FLOW_PATH })
    return reply.redirect(`${config.webOrigin}/login?error=${encodeURIComponent(code)}`, 302)
  }

  app.get('/auth/google/start', limited, async (req, reply) => {
    if (!enabled()) return fail(reply, 'google_not_configured')
    const next = safeNext((req.query as Record<string, unknown>)?.next) ?? ''
    const state = newToken(), nonce = newToken(), verifier = b64url(randomBytes(48))
    const challenge = b64url(createHash('sha256').update(verifier).digest())
    reply.setCookie(FLOW_COOKIE, Buffer.from(JSON.stringify({ state, nonce, verifier, next })).toString('base64url'), {
      httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, path: FLOW_PATH, maxAge: 600,
    })
    const url = new URL(GOOGLE_AUTH_URL)
    url.search = new URLSearchParams({
      client_id: config.googleClientId!, redirect_uri: config.googleRedirectUri, response_type: 'code',
      scope: 'openid email profile', state, nonce, code_challenge: challenge, code_challenge_method: 'S256',
      prompt: 'select_account',
    }).toString()
    return reply.redirect(url.toString(), 302)
  })

  app.get('/auth/google/callback', limited, async (req, reply) => {
    if (!enabled()) return fail(reply, 'google_not_configured')
    const q = (req.query ?? {}) as Record<string, string | undefined>
    if (q.error) return fail(reply, q.error === 'access_denied' ? 'google_denied' : 'google_failed')
    let flow: { state: string; nonce: string; verifier: string; next: string }
    try { flow = JSON.parse(Buffer.from(req.cookies[FLOW_COOKIE] ?? '', 'base64url').toString('utf8')) } catch { return fail(reply, 'oauth_state') }
    if (!q.state || !flow?.state || q.state !== flow.state || !q.code) return fail(reply, 'oauth_state')

    try {
      const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: q.code, client_id: config.googleClientId!, client_secret: config.googleClientSecret!,
          redirect_uri: config.googleRedirectUri, grant_type: 'authorization_code', code_verifier: flow.verifier,
        }),
      })
      if (!tokenRes.ok) throw new OAuthFail('google_failed')
      const { id_token } = (await tokenRes.json()) as { id_token?: string }
      if (!id_token) throw new OAuthFail('google_failed')
      // Google validates the signature; we validate the claims.
      const infoRes = await fetch(`${GOOGLE_TOKENINFO_URL}?id_token=${encodeURIComponent(id_token)}`)
      if (!infoRes.ok) throw new OAuthFail('google_failed')
      const c = (await infoRes.json()) as Record<string, string | boolean | undefined>
      if (c.aud !== config.googleClientId) throw new OAuthFail('google_failed')
      if (c.iss !== 'https://accounts.google.com' && c.iss !== 'accounts.google.com') throw new OAuthFail('google_failed')
      if (!c.exp || Number(c.exp) * 1000 < Date.now()) throw new OAuthFail('google_failed')
      if (c.nonce !== flow.nonce) throw new OAuthFail('oauth_state')
      if (!(c.email_verified === true || c.email_verified === 'true') || typeof c.email !== 'string' || typeof c.sub !== 'string') throw new OAuthFail('google_email_unverified')

      const email = c.email.toLowerCase().trim()
      const sub = c.sub
      let isNew = false
      const [linked] = await db.select({ userId: oauthAccounts.userId }).from(oauthAccounts)
        .where(and(eq(oauthAccounts.provider, 'google'), eq(oauthAccounts.subject, sub))).limit(1)
      let user = linked ? (await db.select().from(users).where(eq(users.id, linked.userId)))[0] : undefined
      if (!user) {
        ;[user] = await db.select().from(users).where(eq(users.email, email))
        if (!user) {
          // Random unusable password; the user can set one later via "Forgot password".
          const role = config.adminEmails.includes(email) ? 'admin' : 'user'
          ;[user] = await db.insert(users).values({ email, passwordHash: await hash(newToken(), ARGON), role }).returning()
          await db.insert(profiles).values({ userId: user.id, fullName: typeof c.name === 'string' ? c.name.slice(0, 120) : null, preferences: defaultPreferences })
          await db.insert(auditLog).values({ userId: user.id, action: 'auth.signup_google' })
          isNew = true
        }
        await db.insert(oauthAccounts).values({ provider: 'google', subject: sub, userId: user.id, email }).onConflictDoNothing()
      }
      if (user.deletionRequestedAt) {
        await db.update(users).set({ deletionRequestedAt: null }).where(eq(users.id, user.id))
        await db.insert(auditLog).values({ userId: user.id, action: 'account.restored' })
      }
      await applyAdminRole(db, config, user)
      await markEmailVerified(db, user.id)
      const token = await createSession(db, user.id, req)
      if (!isNew) await db.insert(auditLog).values({ userId: user.id, action: 'auth.login_google' })
      setSessionCookie(reply, token, config.cookieSecure)
      reply.clearCookie(FLOW_COOKIE, { path: FLOW_PATH })
      return reply.redirect(`${config.webOrigin}${isNew ? '/onboarding' : (safeNext(flow.next) ?? '/app')}`, 302)
    } catch (err) {
      if (err instanceof OAuthFail) return fail(reply, err.code)
      req.log.error({ err }, 'google oauth failed')
      return fail(reply, 'google_failed')
    }
  })
}
