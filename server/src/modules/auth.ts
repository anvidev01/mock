import { hash, verify, Algorithm } from '@node-rs/argon2'
import { and, desc, eq, gt, isNull, ne } from 'drizzle-orm'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { auditLog, profiles, sessions, users } from '../db/schema.js'
import { authTokens, emailVerifications } from '../db/schema-auth.js'
import { createMailer, type Mailer } from '../mail/index.js'
import type { Config } from '../config.js'
import { googleRoutes } from './auth-google.js'
import { COOKIE_NAME, SESSION_DAYS, hashToken, newToken, requireUser, setSessionCookie } from '../lib/auth.js'
import { AppError, notFound } from '../lib/errors.js'
import { idParam, parse } from '../lib/validate.js'
import { policy } from '../domain/plans.js'
import type { Db } from '../db/client.js'

export const ARGON = { algorithm: Algorithm.Argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 }
// Verified against when the email is unknown, so timing does not reveal which emails exist.
let dummyHash: Promise<string> | null = null

const email = z.email().max(254).transform((s) => s.toLowerCase().trim())
const password = z.string().min(8, 'Password must be at least 8 characters').max(200)

export const defaultPreferences = {
  recordingDefault: policy.recordingDefault, // 'off'
  retentionDays: policy.retentionDefaultDays as number | 'until deleted',
  allowAnonymisedTranscripts: false,
  voiceFirst: true,
  emailNotifications: true,
}

const RESET_MINUTES = 30
const VERIFY_HOURS = 48

/** Password policy: 8+ characters and not the same as the email. Returns an error message or null. */
export function passwordProblem(pw: string, mail: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters'
  if (pw.trim().toLowerCase() === mail.trim().toLowerCase()) return 'Password must not be the same as your email'
  return null
}
function assertPassword(pw: string, mail: string) {
  const p = passwordProblem(pw, mail)
  if (p) throw new AppError(400, 'weak_password', p)
}

/** ADMIN_EMAILS is applied on every sign-in (never demotes). Returns the effective role. */
export async function applyAdminRole(db: Db, config: Config, user: { id: string; email: string; role: string }) {
  if (user.role !== 'admin' && config.adminEmails.includes(user.email.toLowerCase())) {
    await db.update(users).set({ role: 'admin' }).where(eq(users.id, user.id))
    await db.insert(auditLog).values({ userId: user.id, action: 'auth.admin_granted' })
    return 'admin'
  }
  return user.role
}

export async function isEmailVerified(db: Db, userId: string) {
  const [v] = await db.select({ userId: emailVerifications.userId }).from(emailVerifications).where(eq(emailVerifications.userId, userId))
  return !!v
}
export async function markEmailVerified(db: Db, userId: string) {
  await db.insert(emailVerifications).values({ userId }).onConflictDoNothing()
}

async function issueToken(db: Db, userId: string, purpose: 'password_reset' | 'email_verify', ttlMs: number) {
  const token = newToken()
  // Only the newest token of a purpose stays valid.
  await db.update(authTokens).set({ usedAt: new Date() }).where(and(eq(authTokens.userId, userId), eq(authTokens.purpose, purpose), isNull(authTokens.usedAt)))
  await db.insert(authTokens).values({ userId, purpose, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + ttlMs) })
  return token
}

/** Atomically consumes a valid, unused, unexpired token. Returns its userId or null. */
async function consumeToken(db: Db, token: string, purpose: 'password_reset' | 'email_verify') {
  const [row] = await db.update(authTokens).set({ usedAt: new Date() })
    .where(and(eq(authTokens.tokenHash, hashToken(token)), eq(authTokens.purpose, purpose), isNull(authTokens.usedAt), gt(authTokens.expiresAt, new Date())))
    .returning({ userId: authTokens.userId })
  return row?.userId ?? null
}

async function sendVerification(mailer: Mailer, db: Db, config: Config, user: { id: string; email: string }) {
  const token = await issueToken(db, user.id, 'email_verify', VERIFY_HOURS * 3600_000)
  const link = `${config.webOrigin}/verify-email?token=${encodeURIComponent(token)}`
  await mailer.send({
    to: user.email, subject: 'Verify your Mocklingo email',
    text: `Confirm your email address for Mocklingo by opening this link (valid ${VERIFY_HOURS} hours):\n\n${link}\n\nIf you did not create an account, ignore this email.`,
  })
}

export async function createSession(db: Db, userId: string, req: FastifyRequest) {
  const token = newToken()
  await db.insert(sessions).values({
    userId, tokenHash: hashToken(token), userAgent: req.headers['user-agent']?.slice(0, 300) ?? null, ip: req.ip,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86400_000),
  })
  return token
}

export async function authRoutes(app: FastifyInstance) {
  const { db, config } = app.deps
  const limited = { config: { rateLimit: { max: config.authRateLimit, timeWindow: '1 minute' } } }
  const mailer = createMailer(config, (m) => app.log.info(m))
  const safeSend = (p: Promise<void>) => p.catch((err) => app.log.error({ err }, 'mail send failed'))

  await app.register(googleRoutes)

  app.get('/auth/providers', async () => ({ google: !!(config.googleClientId && config.googleClientSecret), password: true }))

  app.post('/auth/signup', limited, async (req, reply) => {
    const body = parse(z.object({ email, password, fullName: z.string().trim().max(120).optional() }), req.body)
    const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, body.email))
    if (exists) throw new AppError(409, 'email_taken', 'An account with this email already exists')
    assertPassword(body.password, body.email)
    const role = config.adminEmails.includes(body.email) ? 'admin' : 'user'
    const [user] = await db.insert(users).values({ email: body.email, passwordHash: await hash(body.password, ARGON), role }).returning()
    await db.insert(profiles).values({ userId: user.id, fullName: body.fullName ?? null, preferences: defaultPreferences })
    const token = await createSession(db, user.id, req)
    await db.insert(auditLog).values({ userId: user.id, action: 'auth.signup' })
    setSessionCookie(reply, token, config.cookieSecure)
    await safeSend(sendVerification(mailer, db, config, user))
    reply.code(201)
    return { user: { id: user.id, email: user.email, role: user.role }, token, emailVerified: false }
  })

  app.post('/auth/login', limited, async (req, reply) => {
    const body = parse(z.object({ email, password: z.string().min(1).max(200) }), req.body)
    const [user] = await db.select().from(users).where(eq(users.email, body.email))
    dummyHash ??= hash('not-a-real-password', ARGON)
    const ok = await verify(user?.passwordHash ?? (await dummyHash), body.password).catch(() => false)
    if (!user || !ok) throw new AppError(401, 'invalid_credentials', 'Email or password is incorrect')
    let restored = false
    if (user.deletionRequestedAt) {
      // Logging in within the grace period cancels a pending account deletion.
      await db.update(users).set({ deletionRequestedAt: null }).where(eq(users.id, user.id))
      restored = true
    }
    const role = await applyAdminRole(db, config, user)
    const token = await createSession(db, user.id, req)
    await db.insert(auditLog).values({ userId: user.id, action: restored ? 'account.restored' : 'auth.login' })
    setSessionCookie(reply, token, config.cookieSecure)
    return { user: { id: user.id, email: user.email, role }, token, accountRestored: restored, emailVerified: await isEmailVerified(db, user.id) }
  })

  app.post('/auth/logout', async (req, reply) => {
    if (req.sessionId) await db.delete(sessions).where(eq(sessions.id, req.sessionId))
    reply.clearCookie(COOKIE_NAME, { path: '/' })
    reply.code(204)
  })

  app.get('/auth/me', async (req) => {
    const u = requireUser(req)
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, u.id))
    return { user: u, profile, emailVerified: await isEmailVerified(db, u.id) }
  })

  // ---- Forgot / reset password. Always 200 so responses do not reveal which emails exist.
  app.post('/auth/forgot', { config: { rateLimit: { max: config.authRateLimit, timeWindow: '15 minutes' } } }, async (req) => {
    const body = parse(z.object({ email }), req.body)
    const [user] = await db.select({ id: users.id, email: users.email }).from(users).where(and(eq(users.email, body.email), isNull(users.deletionRequestedAt)))
    if (user) {
      const token = await issueToken(db, user.id, 'password_reset', RESET_MINUTES * 60_000)
      const link = `${config.webOrigin}/reset-password?token=${encodeURIComponent(token)}`
      await db.insert(auditLog).values({ userId: user.id, action: 'auth.reset_requested' })
      await safeSend(mailer.send({
        to: user.email, subject: 'Reset your Mocklingo password',
        text: `Someone (hopefully you) asked to reset your Mocklingo password. Open this link within ${RESET_MINUTES} minutes:\n\n${link}\n\nThe link works once. If you did not ask, ignore this email; your password stays the same.`,
      }))
    }
    return { ok: true, message: "If an account exists for that email, we've sent a reset link." }
  })

  app.post('/auth/reset', limited, async (req) => {
    const body = parse(z.object({ token: z.string().min(10).max(200), password: z.string().max(200) }), req.body)
    // Validate the password against the account before burning the token.
    const [peek] = await db.select({ userId: authTokens.userId, email: users.email }).from(authTokens)
      .innerJoin(users, eq(users.id, authTokens.userId))
      .where(and(eq(authTokens.tokenHash, hashToken(body.token)), eq(authTokens.purpose, 'password_reset'), isNull(authTokens.usedAt), gt(authTokens.expiresAt, new Date())))
    if (!peek) throw new AppError(400, 'invalid_token', 'This reset link is invalid or has expired. Request a new one.')
    assertPassword(body.password, peek.email)
    const userId = await consumeToken(db, body.token, 'password_reset')
    if (!userId) throw new AppError(400, 'invalid_token', 'This reset link is invalid or has expired. Request a new one.')
    await db.update(users).set({ passwordHash: await hash(body.password, ARGON) }).where(eq(users.id, userId))
    await db.delete(sessions).where(eq(sessions.userId, userId))
    await markEmailVerified(db, userId) // they proved they control the inbox
    await db.insert(auditLog).values({ userId, action: 'auth.password_reset' })
    return { ok: true }
  })

  // ---- Email verification
  app.get('/auth/verify', limited, async (req) => {
    const q = parse(z.object({ token: z.string().min(10).max(200) }), req.query)
    const userId = await consumeToken(db, q.token, 'email_verify')
    if (!userId) throw new AppError(400, 'invalid_token', 'This verification link is invalid, already used, or expired.')
    await markEmailVerified(db, userId)
    await db.insert(auditLog).values({ userId, action: 'auth.email_verified' })
    return { ok: true }
  })

  app.post('/auth/verify/resend', { config: { rateLimit: { max: config.authRateLimit, timeWindow: '15 minutes' } } }, async (req) => {
    const u = requireUser(req)
    if (await isEmailVerified(db, u.id)) return { ok: true, alreadyVerified: true }
    await safeSend(sendVerification(mailer, db, config, u))
    return { ok: true }
  })

  app.post('/auth/sessions/revoke-all', async (req) => {
    const u = requireUser(req)
    const body = parse(z.object({ includeCurrent: z.boolean().optional() }).optional(), req.body ?? undefined)
    const where = body?.includeCurrent ? eq(sessions.userId, u.id) : and(eq(sessions.userId, u.id), ne(sessions.id, req.sessionId!))
    const r = await db.delete(sessions).where(where).returning({ id: sessions.id })
    await db.insert(auditLog).values({ userId: u.id, action: 'auth.sessions_revoked' })
    return { revoked: r.length }
  })

  app.post('/auth/password', async (req) => {
    const u = requireUser(req)
    const body = parse(z.object({ currentPassword: z.string().min(1), newPassword: password }), req.body)
    assertPassword(body.newPassword, u.email)
    const [row] = await db.select().from(users).where(eq(users.id, u.id))
    if (!(await verify(row.passwordHash, body.currentPassword).catch(() => false))) throw new AppError(401, 'invalid_credentials', 'Current password is incorrect')
    await db.update(users).set({ passwordHash: await hash(body.newPassword, ARGON) }).where(eq(users.id, u.id))
    // Sign out every other session.
    await db.delete(sessions).where(and(eq(sessions.userId, u.id), ne(sessions.id, req.sessionId!)))
    await db.insert(auditLog).values({ userId: u.id, action: 'auth.password_changed' })
    return { ok: true }
  })

  app.get('/auth/sessions', async (req) => {
    const u = requireUser(req)
    const rows = await db.select({ id: sessions.id, userAgent: sessions.userAgent, ip: sessions.ip, createdAt: sessions.createdAt, lastSeenAt: sessions.lastSeenAt, expiresAt: sessions.expiresAt })
      .from(sessions).where(eq(sessions.userId, u.id)).orderBy(desc(sessions.lastSeenAt))
    return { sessions: rows.map((s) => ({ ...s, current: s.id === req.sessionId })) }
  })

  app.delete('/auth/sessions/:id', async (req, reply) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const r = await db.delete(sessions).where(and(eq(sessions.id, id), eq(sessions.userId, u.id))).returning({ id: sessions.id })
    if (!r.length) throw notFound('Session')
    reply.code(204)
  })
}

export async function profileRoutes(app: FastifyInstance) {
  const { db } = app.deps

  app.get('/profile', async (req) => {
    const u = requireUser(req)
    const [p] = await db.select().from(profiles).where(eq(profiles.userId, u.id))
    return { profile: p }
  })

  app.patch('/profile', async (req) => {
    const u = requireUser(req)
    const body = parse(z.object({
      fullName: z.string().trim().max(120).nullable().optional(),
      targetRole: z.string().trim().max(120).nullable().optional(),
      graduationYear: z.number().int().min(1990).max(2040).nullable().optional(),
      experienceLevel: z.enum(['student', 'fresher', '0-1', '1-3', '3+']).nullable().optional(),
      preferences: z.object({
        recordingDefault: z.enum(['off', 'on']).optional(),
        retentionDays: z.union([z.literal(7), z.literal(30), z.literal(90), z.literal('until deleted')]).optional(),
        allowAnonymisedTranscripts: z.boolean().optional(),
        voiceFirst: z.boolean().optional(),
        emailNotifications: z.boolean().optional(),
      }).strict().optional(),
    }).strict(), req.body)
    const [cur] = await db.select().from(profiles).where(eq(profiles.userId, u.id))
    const { preferences, ...rest } = body
    const [p] = await db.update(profiles).set({
      ...rest,
      preferences: { ...defaultPreferences, ...(cur.preferences as object), ...(preferences ?? {}) },
      updatedAt: new Date(),
    }).where(eq(profiles.userId, u.id)).returning()
    return { profile: p }
  })
}
