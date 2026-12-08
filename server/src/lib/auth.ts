import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, isNull } from 'drizzle-orm'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { sessions, users } from '../db/schema.js'
import { AppError } from './errors.js'
import type { AuthUser } from './context.js'

export const COOKIE_NAME = 'ml_session'
export const SESSION_DAYS = 30

export const newToken = () => randomBytes(32).toString('base64url')
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex')

function readToken(req: FastifyRequest): string | null {
  const h = req.headers.authorization
  if (h?.startsWith('Bearer ')) return h.slice(7).trim() || null
  return req.cookies?.[COOKIE_NAME] ?? null
}

/** Resolves the session (cookie or Bearer) on every request. */
export function registerAuth(app: FastifyInstance) {
  app.decorateRequest('user', null)
  app.decorateRequest('sessionId', null)
  app.addHook('onRequest', async (req) => {
    const token = readToken(req)
    if (!token) return
    const { db } = app.deps
    const [row] = await db
      .select({ sid: sessions.id, lastSeenAt: sessions.lastSeenAt, id: users.id, email: users.email, role: users.role })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date()), isNull(users.deletionRequestedAt)))
      .limit(1)
    if (!row) return
    req.user = { id: row.id, email: row.email, role: row.role }
    req.sessionId = row.sid
    if (Date.now() - row.lastSeenAt.getTime() > 60_000) {
      await db.update(sessions).set({ lastSeenAt: new Date() }).where(eq(sessions.id, row.sid))
    }
  })
}

export function requireUser(req: FastifyRequest): AuthUser {
  if (!req.user) throw new AppError(401, 'unauthorized', 'Sign in required')
  return req.user
}

export function requireAdmin(req: FastifyRequest): AuthUser {
  const u = requireUser(req)
  if (u.role !== 'admin') throw new AppError(403, 'forbidden', 'Admin role required')
  return u
}

export function setSessionCookie(reply: FastifyReply, token: string, secure: boolean) {
  reply.setCookie(COOKIE_NAME, token, {
    httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: SESSION_DAYS * 86400,
  })
}
