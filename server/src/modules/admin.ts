import { and, count, desc, eq, gte, ilike, inArray, sql } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { aiUsageEvents, auditLog, interviews, profiles, questions, reports, subscriptions, users } from '../db/schema.js'
import { questionReviews } from '../db/schema-defense.js'
import { dimensions, interviewTypes, weights } from '../domain/rubric.js'
import { entitlements, type Tier } from '../domain/plans.js'
import { requireAdmin, requireUser } from '../lib/auth.js'
import { getTier, interviewsUsed, resumeCount, usageCount } from '../lib/entitlements.js'
import { AppError, notFound } from '../lib/errors.js'
import { idParam, parse } from '../lib/validate.js'

const DAY = 86400_000
const num = (v: unknown) => Number(v ?? 0)
const dayKey = (d: Date) => d.toISOString().slice(0, 10)

/** Lists the last `days` calendar days (UTC) ending today, oldest first. */
export function dayRange(days: number, now = new Date()) {
  const out: string[] = []
  for (let i = days - 1; i >= 0; i--) out.push(dayKey(new Date(now.getTime() - i * DAY)))
  return out
}

export function percentile(sorted: number[], p: number) {
  if (!sorted.length) return 0
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return sorted[idx]
}

export interface UsageRow { task: string; model: string; inputTokens: number; outputTokens: number; estCostUsd: number; latencyMs: number; ok: boolean; createdAt: Date }

function stats(rows: UsageRow[]) {
  const lat = rows.map((r) => r.latencyMs).sort((a, b) => a - b)
  const errors = rows.filter((r) => !r.ok).length
  const cost = rows.reduce((s, r) => s + r.estCostUsd, 0)
  return {
    calls: rows.length, errors, errorRate: rows.length ? errors / rows.length : 0,
    inputTokens: rows.reduce((s, r) => s + r.inputTokens, 0), outputTokens: rows.reduce((s, r) => s + r.outputTokens, 0),
    estCostUsd: cost, avgCostPerCallUsd: rows.length ? cost / rows.length : 0,
    p50LatencyMs: percentile(lat, 50), p95LatencyMs: percentile(lat, 95),
  }
}

/** Pure summary of ai_usage_events rows: totals, per feature (task), per day. Latency percentiles use nearest-rank. */
export function summarizeUsage(rows: UsageRow[], days: number, now = new Date()) {
  const byTaskMap = new Map<string, UsageRow[]>()
  for (const r of rows) byTaskMap.set(r.task, [...(byTaskMap.get(r.task) ?? []), r])
  const byDayMap = new Map<string, UsageRow[]>()
  for (const r of rows) { const k = dayKey(r.createdAt); byDayMap.set(k, [...(byDayMap.get(k) ?? []), r]) }
  return {
    totals: stats(rows),
    byTask: [...byTaskMap].map(([task, rs]) => ({ task, models: [...new Set(rs.map((r) => r.model))], ...stats(rs) })).sort((a, b) => b.calls - a.calls),
    byDay: dayRange(days, now).map((day) => {
      const rs = byDayMap.get(day) ?? []
      const s = stats(rs)
      return { day, calls: s.calls, errors: s.errors, inputTokens: s.inputTokens, outputTokens: s.outputTokens, estCostUsd: s.estCostUsd }
    }),
  }
}

const STATUSES = ['draft', 'in_review', 'approved', 'retired'] as const
/** Allowed review transitions. */
export const transitions: Record<(typeof STATUSES)[number], readonly string[]> = {
  draft: ['in_review', 'retired'],
  in_review: ['approved', 'draft', 'retired'],
  approved: ['retired', 'in_review'],
  retired: ['draft'],
}

export async function adminConsoleRoutes(app: FastifyInstance) {
  const { db } = app.deps

  app.get('/admin/overview', async (req) => {
    requireAdmin(req)
    const days = 14
    const now = new Date()
    const since = new Date(now.getTime() - (days - 1) * DAY)
    since.setUTCHours(0, 0, 0, 0)
    const [[u], [s7], [ivs], [reps], [fail30], [queue]] = await Promise.all([
      db.select({ n: count() }).from(users),
      db.select({ n: count() }).from(users).where(gte(users.createdAt, new Date(now.getTime() - 7 * DAY))),
      db.select({ n: count() }).from(interviews),
      db.select({ n: count() }).from(reports),
      db.select({ n: count(), failed: sql<number>`count(*) filter (where not ${aiUsageEvents.ok})` }).from(aiUsageEvents).where(gte(aiUsageEvents.createdAt, new Date(now.getTime() - 30 * DAY))),
      db.select({ n: count() }).from(questions).where(eq(questions.status, 'in_review')),
    ])
    const day = sql<string>`to_char(date_trunc('day', ${interviews.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`
    const perDay = await db.select({ day, n: count() }).from(interviews).where(gte(interviews.createdAt, since)).groupBy(day)
    const m = new Map(perDay.map((r) => [r.day, num(r.n)]))
    return {
      users: num(u.n), signups7d: num(s7.n), interviews: num(ivs.n), reports: num(reps.n),
      aiCalls30d: num(fail30.n), aiFailures30d: num(fail30.failed), reviewQueue: num(queue.n),
      interviewsPerDay: dayRange(days, now).map((d) => ({ day: d, count: m.get(d) ?? 0 })),
    }
  })

  app.get('/admin/users', async (req) => {
    requireAdmin(req)
    const q = parse(z.object({ q: z.string().trim().max(200).optional(), limit: z.coerce.number().int().min(1).max(200).default(50) }), req.query)
    const rows = await db.select({ id: users.id, email: users.email, role: users.role, createdAt: users.createdAt, fullName: profiles.fullName })
      .from(users).leftJoin(profiles, eq(profiles.userId, users.id))
      .where(q.q ? ilike(users.email, `%${q.q.replace(/[%_\\]/g, (c) => '\\' + c)}%`) : undefined)
      .orderBy(desc(users.createdAt)).limit(q.limit)
    const ids = rows.map((r) => r.id)
    const subs = ids.length ? await db.select({ userId: subscriptions.userId, tier: subscriptions.tier, createdAt: subscriptions.createdAt })
      .from(subscriptions).where(and(inArray(subscriptions.userId, ids), eq(subscriptions.status, 'active'))).orderBy(desc(subscriptions.createdAt)) : []
    const ivCounts = ids.length ? await db.select({ userId: interviews.userId, n: count(), last: sql<string>`max(${interviews.createdAt})` })
      .from(interviews).where(inArray(interviews.userId, ids)).groupBy(interviews.userId) : []
    const tierOf = new Map<string, string>()
    for (const s of subs) if (!tierOf.has(s.userId)) tierOf.set(s.userId, s.tier)
    const ivOf = new Map(ivCounts.map((r) => [r.userId, r]))
    const [total] = await db.select({ n: count() }).from(users)
    return {
      total: num(total.n),
      users: rows.map((r) => ({ ...r, tier: tierOf.get(r.id) ?? 'Free', interviews: num(ivOf.get(r.id)?.n), lastInterviewAt: ivOf.get(r.id)?.last ?? null })),
    }
  })

  app.get('/admin/users/:id', async (req) => {
    requireAdmin(req)
    const { id } = parse(idParam, req.params)
    const [u] = await db.select({ id: users.id, email: users.email, role: users.role, createdAt: users.createdAt, deletionRequestedAt: users.deletionRequestedAt })
      .from(users).where(eq(users.id, id))
    if (!u) throw notFound('User')
    const [profile] = await db.select({ fullName: profiles.fullName, targetRole: profiles.targetRole, graduationYear: profiles.graduationYear, experienceLevel: profiles.experienceLevel })
      .from(profiles).where(eq(profiles.userId, id))
    const tier = await getTier(db, id)
    const ent = entitlements[tier as Tier]
    const byStatus = await db.select({ status: interviews.status, n: count() }).from(interviews).where(eq(interviews.userId, id)).groupBy(interviews.status)
    const [reps] = await db.select({ n: count(), avg: sql<number>`round(avg(${reports.overall}))` }).from(reports).where(eq(reports.userId, id))
    const [ai] = await db.select({ calls: count(), cost: sql<number>`coalesce(sum(${aiUsageEvents.estCostUsd}), 0)` }).from(aiUsageEvents).where(eq(aiUsageEvents.userId, id))
    // Metadata only: no transcripts, answers, resume text or report content.
    return {
      user: { ...u, ...(profile ?? {}), tier },
      usage: {
        interviews: { used: await interviewsUsed(db, id), limit: ent.interviewsPerMonth },
        resumeAnalyses: { used: await usageCount(db, id, 'resume_analysis'), limit: ent.resumeAnalysesPerMonth },
        jdMatches: { used: await usageCount(db, id, 'jd_match'), limit: ent.jdMatchesPerMonth },
        resumes: await resumeCount(db, id),
      },
      interviewsByStatus: Object.fromEntries(byStatus.map((r) => [r.status, num(r.n)])),
      reports: { count: num(reps.n), averageOverall: reps.avg === null ? null : num(reps.avg) },
      ai: { calls: num(ai.calls), estCostUsd: num(ai.cost) },
    }
  })

  app.post('/admin/questions/:id/review', async (req) => {
    const a = requireAdmin(req)
    const { id } = parse(idParam, req.params)
    const body = parse(z.object({ status: z.enum(STATUSES), comment: z.string().trim().min(3).max(2000) }), req.body)
    const [q] = await db.select().from(questions).where(eq(questions.id, id))
    if (!q) throw notFound('Question')
    const from = q.status as (typeof STATUSES)[number]
    if (!transitions[from]?.includes(body.status)) throw new AppError(409, 'invalid_transition', `A ${from} question cannot move to ${body.status}.`)
    const [row] = await db.update(questions).set({ status: body.status, updatedAt: new Date() }).where(eq(questions.id, id)).returning()
    await db.insert(questionReviews).values({ questionId: id, adminId: a.id, fromStatus: from, toStatus: body.status, comment: body.comment })
    await db.insert(auditLog).values({ userId: a.id, action: 'question.review', meta: { id, from, to: body.status } })
    return { question: row }
  })

  app.get('/admin/questions/:id/reviews', async (req) => {
    requireAdmin(req)
    const { id } = parse(idParam, req.params)
    const rows = await db.select({ id: questionReviews.id, fromStatus: questionReviews.fromStatus, toStatus: questionReviews.toStatus, comment: questionReviews.comment, createdAt: questionReviews.createdAt, adminEmail: users.email })
      .from(questionReviews).leftJoin(users, eq(users.id, questionReviews.adminId))
      .where(eq(questionReviews.questionId, id)).orderBy(desc(questionReviews.createdAt))
    return { reviews: rows }
  })

  app.get('/admin/rubrics', async (req) => {
    requireAdmin(req)
    return { dimensions, types: interviewTypes.map((t) => ({ type: t, weights: weights[t] })) }
  })

  app.get('/admin/content', async (req) => {
    requireAdmin(req)
    // Library articles belong to another module; read-only query, tolerant of the table not existing yet.
    try {
      const r = await db.execute(sql`select id, slug, title, subject, summary, minutes, reviewed_on as "reviewedOn", reviewer, created_at as "createdAt" from articles order by subject, title`)
      return { articles: (r as unknown as { rows: unknown[] }).rows ?? r }
    } catch {
      return { articles: [] }
    }
  })

  app.get('/admin/ai-usage', async (req) => {
    requireAdmin(req)
    const q = parse(z.object({ days: z.coerce.number().int().min(1).max(90).default(14) }), req.query)
    const now = new Date()
    const since = new Date(now.getTime() - (q.days - 1) * DAY)
    since.setUTCHours(0, 0, 0, 0)
    const rows = await db.select({
      task: aiUsageEvents.task, model: aiUsageEvents.model, inputTokens: aiUsageEvents.inputTokens, outputTokens: aiUsageEvents.outputTokens,
      estCostUsd: aiUsageEvents.estCostUsd, latencyMs: aiUsageEvents.latencyMs, ok: aiUsageEvents.ok, createdAt: aiUsageEvents.createdAt,
    }).from(aiUsageEvents).where(gte(aiUsageEvents.createdAt, since)).orderBy(desc(aiUsageEvents.createdAt)).limit(50_000)
    return { since, days: q.days, ...summarizeUsage(rows, q.days, now), recent: rows.slice(0, 25) }
  })
}

/**
 * Test-only plan grant for end-to-end runs. Enabled only when TEST_GRANTS=1 and NODE_ENV is not production;
 * otherwise the route does not exist.
 */
export async function devRoutes(app: FastifyInstance) {
  if (process.env.TEST_GRANTS !== '1' || process.env.NODE_ENV === 'production') return
  const { db } = app.deps
  app.post('/dev/plan', async (req) => {
    const u = requireUser(req)
    const body = parse(z.object({ tier: z.enum(['Free', 'Pro', 'Placement Pass']) }), req.body)
    await db.update(subscriptions).set({ status: 'cancelled' }).where(and(eq(subscriptions.userId, u.id), eq(subscriptions.status, 'active')))
    if (body.tier !== 'Free') await db.insert(subscriptions).values({ userId: u.id, tier: body.tier, status: 'active', provider: 'manual' })
    return { ok: true, tier: body.tier }
  })
}

