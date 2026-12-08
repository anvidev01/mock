import { and, asc, count, eq, inArray, sql } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { articleFeedback, articles, bookmarks, libraryRefs, questionMeta } from '../db/schema-content.js'
import { questions } from '../db/schema.js'
import { requireUser } from '../lib/auth.js'
import { notFound } from '../lib/errors.js'
import { parse } from '../lib/validate.js'

const listQuery = z.object({ subject: z.string().max(40).optional(), q: z.string().trim().max(200).optional() })
const slugParam = z.object({ slug: z.string().regex(/^[a-z0-9-]{1,80}$/) })
const feedbackBody = z.object({ helpful: z.boolean() })

const summaryCols = {
  id: articles.id, slug: articles.slug, title: articles.title, subject: articles.subject, summary: articles.summary,
  minutes: articles.minutes, reviewedOn: articles.reviewedOn, reviewer: articles.reviewer,
}

export async function libraryRoutes(app: FastifyInstance) {
  const { db } = app.deps
  const doc = sql`to_tsvector('english', ${articles.title} || ' ' || ${articles.summary} || ' ' || ${articles.body})`

  app.get('/library/articles', async (req) => {
    requireUser(req)
    const q = parse(listQuery, req.query)
    const conds = []
    if (q.subject && q.subject !== 'all') conds.push(eq(articles.subject, q.subject))
    if (q.q) conds.push(sql`${doc} @@ websearch_to_tsquery('english', ${q.q})`)
    const rows = await db.select(summaryCols).from(articles).where(conds.length ? and(...conds) : undefined)
      .orderBy(q.q ? sql`ts_rank(${doc}, websearch_to_tsquery('english', ${q.q})) desc` : asc(articles.subject), asc(articles.title))
    const subjects = (await db.selectDistinct({ s: articles.subject }).from(articles).orderBy(asc(articles.subject))).map((r) => r.s)
    const refs = await db.select().from(libraryRefs).where(q.subject && q.subject !== 'all' ? eq(libraryRefs.subject, q.subject) : undefined).orderBy(asc(libraryRefs.subject), asc(libraryRefs.title))
    return { articles: rows, subjects, references: q.q ? [] : refs }
  })

  app.get('/library/articles/:slug', async (req) => {
    const u = requireUser(req)
    const { slug } = parse(slugParam, req.params)
    const [a] = await db.select().from(articles).where(eq(articles.slug, slug))
    if (!a) throw notFound('Article')
    const related = (a.relatedQuestionSlugs as string[]).length
      ? await db.select({ id: questions.id, slug: questionMeta.slug, title: questionMeta.title, difficulty: questions.difficulty, practiceType: questionMeta.practiceType })
        .from(questionMeta).innerJoin(questions, eq(questions.id, questionMeta.questionId))
        .where(and(inArray(questionMeta.slug, a.relatedQuestionSlugs as string[]), eq(questions.status, 'approved')))
      : []
    const [mine] = await db.select({ helpful: articleFeedback.helpful }).from(articleFeedback).where(and(eq(articleFeedback.userId, u.id), eq(articleFeedback.articleId, a.id)))
    const [helpfulCount] = await db.select({ n: count() }).from(articleFeedback).where(and(eq(articleFeedback.articleId, a.id), eq(articleFeedback.helpful, true)))
    const [bm] = await db.select({ id: bookmarks.id }).from(bookmarks).where(and(eq(bookmarks.userId, u.id), eq(bookmarks.kind, 'article'), eq(bookmarks.targetId, a.id)))
    const refs = await db.select().from(libraryRefs).where(eq(libraryRefs.subject, a.subject)).orderBy(asc(libraryRefs.title))
    const order = a.relatedQuestionSlugs as string[]
    related.sort((x, y) => order.indexOf(x.slug) - order.indexOf(y.slug))
    const { relatedQuestionSlugs: _r, ...rest } = a
    return { article: { ...rest, related, references: refs, helpfulCount: helpfulCount.n, myFeedback: mine ? mine.helpful : null, bookmarkId: bm?.id ?? null } }
  })

  app.post('/library/articles/:slug/feedback', async (req) => {
    const u = requireUser(req)
    const { slug } = parse(slugParam, req.params)
    const { helpful } = parse(feedbackBody, req.body)
    const [a] = await db.select({ id: articles.id }).from(articles).where(eq(articles.slug, slug))
    if (!a) throw notFound('Article')
    await db.insert(articleFeedback).values({ userId: u.id, articleId: a.id, helpful })
      .onConflictDoUpdate({ target: [articleFeedback.userId, articleFeedback.articleId], set: { helpful, createdAt: new Date() } })
    const [c] = await db.select({ n: count() }).from(articleFeedback).where(and(eq(articleFeedback.articleId, a.id), eq(articleFeedback.helpful, true)))
    return { myFeedback: helpful, helpfulCount: c.n }
  })
}
