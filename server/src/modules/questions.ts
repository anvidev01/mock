import { and, desc, eq, sql, type SQL } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Db } from '../db/client.js'
import { knowledgeGaps, questions } from '../db/schema.js'
import { bookmarks, questionAttempts, questionMeta } from '../db/schema-content.js'
import { requireUser } from '../lib/auth.js'
import { notFound } from '../lib/errors.js'
import { parse } from '../lib/validate.js'
import { runAI } from '../ai/run.js'
import type { AITask } from '../ai/provider.js'

const WEAK_BELOW = 50

/** Practice subject for core bank rows that have no question_meta row. */
const subjectExpr = sql`coalesce(m.bank_subject, case q.type when 'DSA' then 'DSA' when 'System design' then 'System design' when 'HR' then 'HR'
  when 'Behavioural' then 'Behavioural' when 'Technical' then 'Backend' else case q.subject when 'Operating Systems' then 'OS'
  when 'Computer Networks' then 'CN' else q.subject end end)`
const typeExpr = sql`coalesce(m.practice_type, case when q.type in ('HR','Behavioural') then 'Behavioural' when q.type = 'System design' then 'Scenario' else 'Conceptual' end)`
const docExpr = sql`to_tsvector('english', q.text || ' ' || q.subject || ' ' || q.topic || ' ' || q.competency)`

const listQuery = z.object({
  subject: z.string().max(40).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  type: z.enum(['Conceptual', 'Coding', 'Scenario', 'Behavioural']).optional(),
  status: z.enum(['new', 'attempted', 'weak', 'bookmarked']).optional(),
  q: z.string().trim().max(200).optional(),
  gaps: z.enum(['true', 'false']).optional(),
})
const keyParam = z.object({ key: z.string().regex(/^[a-z0-9-]{1,80}$/) })
const attemptBody = z.object({ answer: z.string().trim().min(1).max(20000), language: z.enum(['javascript', 'java', 'python', 'cpp', 'sql']).optional() })
const attemptParams = z.object({ key: z.string().regex(/^[a-z0-9-]{1,80}$/), attemptId: z.uuid() })

export const PracticeFeedback = z.object({
  score: z.number().int().min(0).max(100),
  summary: z.string().min(1).max(1200),
  strengths: z.array(z.string().max(300)).max(5),
  improvements: z.array(z.string().max(300)).max(6),
  complexity: z.string().max(300).nullable().optional(),
})

/** Builds an OR tsquery string from the user's open knowledge gaps, or null if there are none. */
async function gapQuery(db: Db, userId: string) {
  const gaps = await db.select({ s: knowledgeGaps.subject, c: knowledgeGaps.competency, t: knowledgeGaps.subtopic })
    .from(knowledgeGaps).where(and(eq(knowledgeGaps.userId, userId), eq(knowledgeGaps.status, 'open')))
  const words = [...new Set(gaps.map((g) => `${g.t} ${g.c}`).join(' ').toLowerCase().match(/[a-z][a-z0-9]{2,}/g) ?? [])].slice(0, 40)
  return { tsq: words.length ? words.join(' | ') : null, gaps }
}

interface Row {
  id: string; slug: string | null; title: string; difficulty: string; subject: string; type: string; companies: string[]; tags: string[]
  attempts: number; last_score: number | null; bookmark_id: string | null; gap: boolean
}

function shape(r: Row) {
  const status = r.attempts === 0 ? 'new' : r.last_score !== null && r.last_score < WEAK_BELOW ? 'weak' : 'attempted'
  return {
    id: r.id, slug: r.slug, title: r.title, subject: r.subject, difficulty: r.difficulty, type: r.type, companies: r.companies, tags: r.tags,
    status, attempts: r.attempts, lastScore: r.last_score, bookmarkId: r.bookmark_id, gap: r.gap,
  }
}

async function selectBank(db: Db, userId: string, where: SQL[], tsq: string | null, order: SQL = sql`subject, title`, limit = 500) {
  const gapExpr = tsq ? sql`(${docExpr} @@ to_tsquery('english', ${tsq}))` : sql`false`
  const r = await db.execute(sql`
    select * from (
      select q.id, m.slug, coalesce(m.title, q.text) as title, q.difficulty, ${subjectExpr} as subject, ${typeExpr} as type,
        coalesce(m.companies, '[]'::jsonb) as companies, coalesce(m.tags, to_jsonb(array[q.topic])) as tags,
        coalesce(a.attempts, 0)::int as attempts, a.last_score, b.id as bookmark_id, ${gapExpr} as gap,
        ${docExpr} as doc, q.created_at
      from questions q
      left join question_meta m on m.question_id = q.id
      left join lateral (
        select count(*) as attempts,
          (select x.score from question_attempts x where x.user_id = ${userId} and x.question_id = q.id order by x.created_at desc limit 1) as last_score
        from question_attempts y where y.user_id = ${userId} and y.question_id = q.id
      ) a on true
      left join bookmarks b on b.user_id = ${userId} and b.kind = 'question' and b.target_id = q.id
      where q.status = 'approved'
    ) t
    ${where.length ? sql`where ${sql.join(where, sql` and `)}` : sql``}
    order by ${order} limit ${limit}`)
  return (r.rows as unknown as Row[]).map(shape)
}

export async function questionRoutes(app: FastifyInstance) {
  const { db } = app.deps

  app.get('/questions', async (req) => {
    const u = requireUser(req)
    const f = parse(listQuery, req.query)
    const { tsq } = await gapQuery(db, u.id)
    const where: SQL[] = []
    if (f.subject && f.subject !== 'all') where.push(sql`subject = ${f.subject}`)
    if (f.difficulty) where.push(sql`difficulty = ${f.difficulty}`)
    if (f.type) where.push(sql`type = ${f.type}`)
    if (f.status === 'new') where.push(sql`attempts = 0`)
    if (f.status === 'attempted') where.push(sql`attempts > 0`)
    if (f.status === 'weak') where.push(sql`last_score is not null and last_score < ${WEAK_BELOW}`)
    if (f.status === 'bookmarked') where.push(sql`bookmark_id is not null`)
    if (f.gaps === 'true') where.push(sql`gap`)
    if (f.q) where.push(sql`(doc @@ websearch_to_tsquery('english', ${f.q}) or title ilike ${'%' + f.q.replace(/[%_\\]/g, '') + '%'})`)
    const order = f.q ? sql`ts_rank(doc, websearch_to_tsquery('english', ${f.q})) desc, title` : sql`subject, title`
    const items = await selectBank(db, u.id, where, tsq, order)
    const all = await selectBank(db, u.id, [], tsq)
    return {
      questions: items,
      subjects: [...new Set(all.map((x) => x.subject))].sort(),
      summary: { total: all.length, attempted: all.filter((x) => x.status !== 'new').length, weak: all.filter((x) => x.status === 'weak').length, inGaps: all.filter((x) => x.gap).length },
    }
  })

  app.get('/questions/recommended', async (req) => {
    const u = requireUser(req)
    const { tsq, gaps } = await gapQuery(db, u.id)
    if (!tsq) return { questions: [], gaps: [] }
    const items = await selectBank(db, u.id, [sql`gap`], tsq, sql`(attempts = 0) desc, ts_rank(doc, to_tsquery('english', ${tsq})) desc`, 20)
    return { questions: items, gaps: [...new Set(gaps.map((g) => g.t))] }
  })

  /** Detail by uuid or practice slug. */
  async function loadQuestion(key: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(key)
    const [row] = await db.select({ q: questions, m: questionMeta }).from(questions).leftJoin(questionMeta, eq(questionMeta.questionId, questions.id))
      .where(and(isUuid ? eq(questions.id, key) : eq(questionMeta.slug, key), eq(questions.status, 'approved')))
    if (!row) throw notFound('Question')
    return row
  }

  app.get('/questions/:key', async (req) => {
    const u = requireUser(req)
    const { key } = parse(keyParam, req.params)
    const { q, m } = await loadQuestion(key)
    const attempts = await db.select().from(questionAttempts).where(and(eq(questionAttempts.userId, u.id), eq(questionAttempts.questionId, q.id))).orderBy(desc(questionAttempts.createdAt)).limit(10)
    const [bm] = await db.select({ id: bookmarks.id }).from(bookmarks).where(and(eq(bookmarks.userId, u.id), eq(bookmarks.kind, 'question'), eq(bookmarks.targetId, q.id)))
    const [shaped] = await selectBank(db, u.id, [sql`id = ${q.id}`], null)
    return {
      question: {
        ...shaped, text: q.text, competency: q.competency, topic: q.topic, outline: (m?.outline as string[] | undefined) ?? [], problem: m?.problem ?? null,
        bookmarkId: bm?.id ?? null, attemptHistory: attempts,
      },
    }
  })

  app.post('/questions/:key/attempts', async (req, reply) => {
    const u = requireUser(req)
    const { key } = parse(keyParam, req.params)
    const body = parse(attemptBody, req.body)
    const { q } = await loadQuestion(key)
    const [row] = await db.insert(questionAttempts).values({ userId: u.id, questionId: q.id, answer: body.answer, language: body.language ?? null }).returning()
    reply.code(201)
    return { attempt: row }
  })

  /** Asks the LLM to review a saved attempt. 503 when AI is not configured or unreachable; the attempt stays saved. */
  app.post('/questions/:key/attempts/:attemptId/feedback', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (req) => {
    const u = requireUser(req)
    const { key, attemptId } = parse(attemptParams, req.params)
    const { q, m } = await loadQuestion(key)
    const [att] = await db.select().from(questionAttempts).where(and(eq(questionAttempts.id, attemptId), eq(questionAttempts.userId, u.id), eq(questionAttempts.questionId, q.id)))
    if (!att) throw notFound('Attempt')
    if (att.feedback) return { attempt: att }
    const isCode = m?.practiceType === 'Coding'
    const outline = (m?.outline as string[] | undefined) ?? []
    const system = isCode
      ? 'You are a senior engineer reviewing a candidate\'s solution to an interview coding problem. The code was NOT executed; judge it by reading. Be specific and honest. Respond only with JSON: {"score":0-100,"summary":string,"strengths":string[],"improvements":string[],"complexity":string|null}.'
      : 'You are an interviewer grading a candidate\'s typed answer to an SDE-1 interview question. Be specific and honest; do not invent content the candidate did not write. Respond only with JSON: {"score":0-100,"summary":string,"strengths":string[],"improvements":string[],"complexity":null}.'
    const user = [
      `Question: ${m?.title ?? q.text}`,
      outline.length ? `A strong answer covers:\n- ${outline.join('\n- ')}` : '',
      isCode ? `Language: ${att.language ?? 'unknown'}\nCode:\n${att.answer}` : `Candidate answer:\n${att.answer}`,
    ].filter(Boolean).join('\n\n')
    const { data, model } = await runAI(app.deps, { userId: u.id }, PracticeFeedback, { task: (isCode ? 'code_review' : 'practice_feedback') as AITask, system, user, maxTokens: 1200 })
    const [updated] = await db.update(questionAttempts).set({ score: data.score, feedback: data, model }).where(eq(questionAttempts.id, att.id)).returning()
    return { attempt: updated }
  })
}
