import { and, desc, eq, inArray } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Db } from '../db/client.js'
import { interviewTurns, interviews, questions, reports } from '../db/schema.js'
import { articles, bookmarks, questionMeta } from '../db/schema-content.js'
import { requireUser } from '../lib/auth.js'
import { notFound } from '../lib/errors.js'
import { idParam, parse } from '../lib/validate.js'

const kinds = ['question', 'article', 'turn'] as const
type Kind = (typeof kinds)[number]

const createBody = z.object({ kind: z.enum(kinds), targetId: z.uuid(), note: z.string().trim().max(1000).optional() })
const listQuery = z.object({ kind: z.enum(kinds).optional() })

/** Confirms the target exists and is visible to the user (turns must belong to one of their interviews). */
async function assertTarget(db: Db, userId: string, kind: Kind, targetId: string) {
  let ok = false
  if (kind === 'question') ok = (await db.select({ id: questions.id }).from(questions).where(and(eq(questions.id, targetId), eq(questions.status, 'approved')))).length > 0
  else if (kind === 'article') ok = (await db.select({ id: articles.id }).from(articles).where(eq(articles.id, targetId))).length > 0
  else ok = (await db.select({ id: interviewTurns.id }).from(interviewTurns).innerJoin(interviews, eq(interviews.id, interviewTurns.interviewId))
    .where(and(eq(interviewTurns.id, targetId), eq(interviews.userId, userId)))).length > 0
  if (!ok) throw notFound(kind === 'turn' ? 'Interview turn' : kind === 'question' ? 'Question' : 'Article')
}

export interface BookmarkTarget { title: string; subtitle: string | null; link: string | null; excerpt?: string | null }

async function resolveTargets(db: Db, userId: string, rows: { kind: string; targetId: string }[]) {
  const ids = (k: Kind) => rows.filter((r) => r.kind === k).map((r) => r.targetId)
  const out = new Map<string, BookmarkTarget>()
  const qIds = ids('question')
  if (qIds.length) {
    const qs = await db.select({ id: questions.id, text: questions.text, subject: questions.subject, difficulty: questions.difficulty, slug: questionMeta.slug, title: questionMeta.title, bankSubject: questionMeta.bankSubject, practiceType: questionMeta.practiceType })
      .from(questions).leftJoin(questionMeta, eq(questionMeta.questionId, questions.id)).where(inArray(questions.id, qIds))
    for (const q of qs) out.set(q.id, {
      title: q.title ?? q.text, subtitle: `${q.bankSubject ?? q.subject} · ${q.difficulty}`,
      link: q.practiceType === 'Coding' && q.slug ? `/app/practice/code/${q.slug}` : `/app/practice?open=${q.id}`,
    })
  }
  const aIds = ids('article')
  if (aIds.length) {
    const as = await db.select({ id: articles.id, title: articles.title, subject: articles.subject, slug: articles.slug, minutes: articles.minutes }).from(articles).where(inArray(articles.id, aIds))
    for (const a of as) out.set(a.id, { title: a.title, subtitle: `${a.subject} · ${a.minutes} min read`, link: `/app/library/${a.slug}` })
  }
  const tIds = ids('turn')
  if (tIds.length) {
    const ts = await db.select({ id: interviewTurns.id, question: interviewTurns.question, answer: interviewTurns.answer, interviewId: interviews.id, type: interviews.type, reportId: reports.id })
      .from(interviewTurns).innerJoin(interviews, eq(interviews.id, interviewTurns.interviewId)).leftJoin(reports, eq(reports.interviewId, interviews.id))
      .where(and(inArray(interviewTurns.id, tIds), eq(interviews.userId, userId)))
    for (const t of ts) out.set(t.id, {
      title: t.question, subtitle: `${t.type} interview`, excerpt: t.answer ? t.answer.slice(0, 240) : null,
      link: t.reportId ? `/app/interviews/${t.interviewId}/report` : `/app/interviews/${t.interviewId}`,
    })
  }
  return out
}

export async function bookmarkRoutes(app: FastifyInstance) {
  const { db } = app.deps

  app.get('/bookmarks', async (req) => {
    const u = requireUser(req)
    const q = parse(listQuery, req.query)
    const where = q.kind ? and(eq(bookmarks.userId, u.id), eq(bookmarks.kind, q.kind)) : eq(bookmarks.userId, u.id)
    const rows = await db.select().from(bookmarks).where(where).orderBy(desc(bookmarks.createdAt))
    const targets = await resolveTargets(db, u.id, rows)
    return { bookmarks: rows.filter((r) => targets.has(r.targetId)).map((r) => ({ ...r, target: targets.get(r.targetId)! })) }
  })

  app.post('/bookmarks', async (req, reply) => {
    const u = requireUser(req)
    const b = parse(createBody, req.body)
    await assertTarget(db, u.id, b.kind, b.targetId)
    const [row] = await db.insert(bookmarks).values({ userId: u.id, kind: b.kind, targetId: b.targetId, note: b.note || null })
      .onConflictDoUpdate({ target: [bookmarks.userId, bookmarks.kind, bookmarks.targetId], set: { note: b.note || null } }).returning()
    reply.code(201)
    return { bookmark: row }
  })

  app.delete('/bookmarks/:id', async (req, reply) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const [row] = await db.delete(bookmarks).where(and(eq(bookmarks.id, id), eq(bookmarks.userId, u.id))).returning()
    if (!row) throw notFound('Bookmark')
    reply.code(204)
  })
}
