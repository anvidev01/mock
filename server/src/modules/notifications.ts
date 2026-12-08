import { and, count, desc, eq, isNull } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Db } from '../db/client.js'
import { notifications } from '../db/schema-content.js'
import { requireUser } from '../lib/auth.js'
import { notFound } from '../lib/errors.js'
import { idParam, parse } from '../lib/validate.js'

export type NotificationType = 'report_ready' | 'learning_tasks' | 'resume_parsed'

/** Records an in-app notification. Never throws: a failed notification must not fail the event that caused it. */
export async function notify(db: Db, userId: string, type: NotificationType, title: string, body: string, link: string | null = null) {
  try {
    await db.insert(notifications).values({ userId, type, title, body, link })
  } catch {
    /* best effort */
  }
}

const listQuery = z.object({ unread: z.enum(['true', 'false']).optional(), limit: z.coerce.number().int().min(1).max(100).default(50) })

export async function notificationRoutes(app: FastifyInstance) {
  const { db } = app.deps
  const unreadCount = async (userId: string) =>
    (await db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt))))[0].n

  app.get('/notifications', async (req) => {
    const u = requireUser(req)
    const q = parse(listQuery, req.query)
    const where = q.unread === 'true' ? and(eq(notifications.userId, u.id), isNull(notifications.readAt)) : eq(notifications.userId, u.id)
    const items = await db.select().from(notifications).where(where).orderBy(desc(notifications.createdAt)).limit(q.limit)
    return { notifications: items, unread: await unreadCount(u.id) }
  })

  app.get('/notifications/unread-count', async (req) => {
    const u = requireUser(req)
    return { unread: await unreadCount(u.id) }
  })

  app.post('/notifications/:id/read', async (req) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const [row] = await db.update(notifications).set({ readAt: new Date() })
      .where(and(eq(notifications.id, id), eq(notifications.userId, u.id))).returning()
    if (!row) throw notFound('Notification')
    return { notification: row, unread: await unreadCount(u.id) }
  })

  app.post('/notifications/read-all', async (req) => {
    const u = requireUser(req)
    await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, u.id), isNull(notifications.readAt)))
    return { unread: 0 }
  })
}
