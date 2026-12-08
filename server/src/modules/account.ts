import { verify } from '@node-rs/argon2'
import { and, count, desc, eq, gte, inArray, isNotNull, lt, sql, sum } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Db } from '../db/client.js'
import {
  aiUsageEvents, auditLog, interviewTurns, interviews, jdMatches, jobDescriptions, knowledgeGaps, learningTasks,
  profiles, questions, reports, resumes, sessions, subscriptions, users,
} from '../db/schema.js'
import { entitlements, policy, prices, rules, type Tier } from '../domain/plans.js'
import { interviewTypes } from '../domain/rubric.js'
import { requireAdmin, requireUser, COOKIE_NAME } from '../lib/auth.js'
import { resumeClaims } from '../db/schema-defense.js'
import { getEntitlements, interviewsUsed, monthStart, resumeCount, usageCount } from '../lib/entitlements.js'
import { AppError, notFound } from '../lib/errors.js'
import { idParam, parse } from '../lib/validate.js'
import type { Storage } from '../storage/index.js'

// ---------------- Billing ----------------
export async function billingRoutes(app: FastifyInstance) {
  const { db, payments } = app.deps

  app.get('/billing/plans', async () => ({ entitlements, prices, rules, policy }))

  app.get('/billing/usage', async (req) => {
    const u = requireUser(req)
    const { tier, ent } = await getEntitlements(db, u.id)
    return {
      tier, periodStart: monthStart(),
      interviews: { used: await interviewsUsed(db, u.id), limit: ent.interviewsPerMonth },
      resumeAnalyses: { used: await usageCount(db, u.id, 'resume_analysis'), limit: ent.resumeAnalysesPerMonth },
      jdMatches: { used: await usageCount(db, u.id, 'jd_match'), limit: ent.jdMatchesPerMonth },
      resumeVersions: { used: await resumeCount(db, u.id), limit: ent.resumeVersions },
      entitlements: ent,
      // The counting rule, so every screen can explain the counter the same way.
      rules: { shortSessionMinutes: rules.shortSessionMinutes, reassessmentsUseCredit: rules.reassessmentsUseCredit },
    }
  })

  app.post('/billing/checkout', async (req) => {
    const u = requireUser(req)
    const body = parse(z.object({ product: z.enum(['proMonthly', 'proYearly', 'placementPass', 'pack-5', 'pack-15']) }), req.body)
    if (!payments) throw new AppError(501, 'payments_not_configured', 'Payments are not configured yet (Razorpay test mode planned).')
    return payments.createCheckout({ userId: u.id, product: body.product })
  })

  app.post('/billing/webhook', async () => {
    if (!payments) throw new AppError(501, 'payments_not_configured', 'Payments are not configured yet (Razorpay test mode planned).')
    throw new AppError(501, 'not_implemented', 'Webhook handling is not implemented.')
  })
}

// ---------------- Privacy ----------------
export async function deleteAllResumes(db: Db, storage: Storage, userId: string) {
  const rows = await db.delete(resumes).where(eq(resumes.userId, userId)).returning({ key: resumes.storageKey })
  for (const r of rows) await storage.delete(r.key)
  return rows.length
}

/** Hard-deletes accounts whose 14-day grace period has passed. */
export async function purgeDeletedAccounts(db: Db, storage: Storage, now = new Date()) {
  const cutoff = new Date(now.getTime() - policy.accountDeletionGraceDays * 86400_000)
  const due = await db.select({ id: users.id }).from(users).where(and(isNotNull(users.deletionRequestedAt), lt(users.deletionRequestedAt, cutoff)))
  for (const u of due) {
    await deleteAllResumes(db, storage, u.id)
    await db.delete(users).where(eq(users.id, u.id))
  }
  return due.length
}

export async function privacyRoutes(app: FastifyInstance) {
  const { db, storage } = app.deps

  app.get('/privacy/export', async (req, reply) => {
    const u = requireUser(req)
    const [user] = await db.select({ id: users.id, email: users.email, role: users.role, createdAt: users.createdAt }).from(users).where(eq(users.id, u.id))
    const ivs = await db.select().from(interviews).where(eq(interviews.userId, u.id))
    const turns = ivs.length ? await db.select().from(interviewTurns).where(inArray(interviewTurns.interviewId, ivs.map((i) => i.id))) : []
    const data = {
      exportedAt: new Date(), user,
      profile: (await db.select().from(profiles).where(eq(profiles.userId, u.id)))[0] ?? null,
      sessions: await db.select({ id: sessions.id, createdAt: sessions.createdAt, lastSeenAt: sessions.lastSeenAt, userAgent: sessions.userAgent }).from(sessions).where(eq(sessions.userId, u.id)),
      subscriptions: await db.select().from(subscriptions).where(eq(subscriptions.userId, u.id)),
      resumes: (await db.select().from(resumes).where(eq(resumes.userId, u.id))).map(({ storageKey: _k, ...r }) => r),
      jobDescriptions: await db.select().from(jobDescriptions).where(eq(jobDescriptions.userId, u.id)),
      jdMatches: await db.select().from(jdMatches).where(eq(jdMatches.userId, u.id)),
      interviews: ivs.map((i) => ({ ...i, turns: turns.filter((t) => t.interviewId === i.id) })),
      reports: await db.select().from(reports).where(eq(reports.userId, u.id)),
      knowledgeGaps: await db.select().from(knowledgeGaps).where(eq(knowledgeGaps.userId, u.id)),
      learningTasks: await db.select().from(learningTasks).where(eq(learningTasks.userId, u.id)),
    }
    reply.header('content-disposition', 'attachment; filename="mocklingo-export.json"')
    return data
  })

  app.delete('/privacy/resumes', async (req) => {
    const u = requireUser(req)
    return { deleted: await deleteAllResumes(db, storage, u.id) }
  })

  /** Deletes all interview transcripts and removes quoted evidence from reports. Scores stay. */
  app.delete('/privacy/transcripts', async (req) => {
    const u = requireUser(req)
    const ivs = await db.select({ id: interviews.id }).from(interviews).where(eq(interviews.userId, u.id))
    let deleted = 0
    if (ivs.length) deleted = (await db.delete(interviewTurns).where(inArray(interviewTurns.interviewId, ivs.map((i) => i.id))).returning({ id: interviewTurns.id })).length
    const rs = await db.select({ id: reports.id, dimensions: reports.dimensions }).from(reports).where(eq(reports.userId, u.id))
    for (const r of rs) {
      const dims = (r.dimensions as { claims: unknown[] }[]).map((d) => ({ ...d, claims: [] }))
      await db.update(reports).set({ dimensions: dims, answerFeedback: [] }).where(eq(reports.id, r.id))
    }
    await db.update(resumeClaims).set({ evidenceQuote: null, evidenceTurnId: null }).where(eq(resumeClaims.userId, u.id))
    return { deletedTurns: deleted }
  })

  app.delete('/privacy/account', async (req, reply) => {
    const u = requireUser(req)
    const body = parse(z.object({ password: z.string().min(1) }), req.body)
    const [row] = await db.select().from(users).where(eq(users.id, u.id))
    if (!(await verify(row.passwordHash, body.password).catch(() => false))) throw new AppError(401, 'invalid_credentials', 'Password is incorrect')
    const now = new Date()
    await db.update(users).set({ deletionRequestedAt: now }).where(eq(users.id, u.id))
    await db.delete(sessions).where(eq(sessions.userId, u.id))
    await db.insert(auditLog).values({ userId: u.id, action: 'account.deletion_requested' })
    reply.clearCookie(COOKIE_NAME, { path: '/' })
    const purgeAfter = new Date(now.getTime() + policy.accountDeletionGraceDays * 86400_000)
    return { deletionRequestedAt: now, purgeAfter, message: `Your account will be deleted on ${purgeAfter.toDateString()}. Sign in before then to cancel.` }
  })
}

// ---------------- Admin ----------------
const QuestionBody = z.object({
  text: z.string().trim().min(10).max(1000),
  type: z.enum(interviewTypes as [string, ...string[]]),
  subject: z.string().trim().min(1).max(80),
  competency: z.string().trim().min(1).max(80),
  topic: z.string().trim().min(1).max(80),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  status: z.enum(['draft', 'in_review', 'approved', 'retired']).optional(),
})

export async function adminRoutes(app: FastifyInstance) {
  const { db } = app.deps

  app.get('/admin/questions', async (req) => {
    requireAdmin(req)
    const q = parse(z.object({ status: z.enum(['draft', 'in_review', 'approved', 'retired']).optional(), type: z.string().optional() }), req.query)
    const rows = await db.select().from(questions)
      .where(and(q.status ? eq(questions.status, q.status) : undefined, q.type ? eq(questions.type, q.type) : undefined))
      .orderBy(desc(questions.updatedAt))
    return { questions: rows }
  })

  app.post('/admin/questions', async (req, reply) => {
    const a = requireAdmin(req)
    const body = parse(QuestionBody, req.body)
    const [row] = await db.insert(questions).values({ ...body, status: body.status ?? 'draft', source: 'admin', createdBy: a.id }).returning()
    await db.insert(auditLog).values({ userId: a.id, action: 'question.create', meta: { id: row.id } })
    reply.code(201)
    return { question: row }
  })

  app.patch('/admin/questions/:id', async (req) => {
    const a = requireAdmin(req)
    const { id } = parse(idParam, req.params)
    const body = parse(QuestionBody.partial(), req.body)
    const [row] = await db.update(questions).set({ ...body, updatedAt: new Date() }).where(eq(questions.id, id)).returning()
    if (!row) throw notFound('Question')
    await db.insert(auditLog).values({ userId: a.id, action: 'question.update', meta: { id, ...body } })
    return { question: row }
  })

  app.delete('/admin/questions/:id', async (req, reply) => {
    const a = requireAdmin(req)
    const { id } = parse(idParam, req.params)
    const r = await db.delete(questions).where(eq(questions.id, id)).returning({ id: questions.id })
    if (!r.length) throw notFound('Question')
    await db.insert(auditLog).values({ userId: a.id, action: 'question.delete', meta: { id } })
    reply.code(204)
  })

  app.patch('/admin/users/:id', async (req) => {
    const a = requireAdmin(req)
    const { id } = parse(idParam, req.params)
    const body = parse(z.object({ role: z.enum(['user', 'admin']).optional(), tier: z.enum(['Free', 'Pro', 'Placement Pass']).optional() }), req.body)
    const [u] = await db.select({ id: users.id }).from(users).where(eq(users.id, id))
    if (!u) throw notFound('User')
    if (body.role) await db.update(users).set({ role: body.role }).where(eq(users.id, id))
    if (body.tier) {
      await db.update(subscriptions).set({ status: 'cancelled' }).where(and(eq(subscriptions.userId, id), eq(subscriptions.status, 'active')))
      if (body.tier !== 'Free') await db.insert(subscriptions).values({ userId: id, tier: body.tier as Tier, status: 'active', provider: 'manual' })
    }
    await db.insert(auditLog).values({ userId: a.id, action: 'user.update', meta: { id, ...body } })
    return { ok: true }
  })

  app.get('/admin/ai-usage/summary', async (req) => {
    requireAdmin(req)
    const q = parse(z.object({ days: z.coerce.number().int().min(1).max(365).default(30) }), req.query)
    const since = new Date(Date.now() - q.days * 86400_000)
    const where = gte(aiUsageEvents.createdAt, since)
    const [totals] = await db.select({
      calls: count(), inputTokens: sum(aiUsageEvents.inputTokens), outputTokens: sum(aiUsageEvents.outputTokens), estCostUsd: sum(aiUsageEvents.estCostUsd),
      failures: sql<number>`count(*) filter (where not ${aiUsageEvents.ok})`,
    }).from(aiUsageEvents).where(where)
    const byTask = await db.select({ task: aiUsageEvents.task, model: aiUsageEvents.model, calls: count(), inputTokens: sum(aiUsageEvents.inputTokens), outputTokens: sum(aiUsageEvents.outputTokens), estCostUsd: sum(aiUsageEvents.estCostUsd), avgLatencyMs: sql<number>`round(avg(${aiUsageEvents.latencyMs}))` })
      .from(aiUsageEvents).where(where).groupBy(aiUsageEvents.task, aiUsageEvents.model)
    const day = sql<string>`to_char(date_trunc('day', ${aiUsageEvents.createdAt}), 'YYYY-MM-DD')`
    const byDay = await db.select({ day, calls: count(), estCostUsd: sum(aiUsageEvents.estCostUsd) }).from(aiUsageEvents).where(where).groupBy(day).orderBy(day)
    const num = (v: unknown) => Number(v ?? 0)
    return {
      since,
      totals: { calls: num(totals.calls), failures: num(totals.failures), inputTokens: num(totals.inputTokens), outputTokens: num(totals.outputTokens), estCostUsd: num(totals.estCostUsd) },
      byTask: byTask.map((r) => ({ ...r, inputTokens: num(r.inputTokens), outputTokens: num(r.outputTokens), estCostUsd: num(r.estCostUsd), avgLatencyMs: num(r.avgLatencyMs) })),
      byDay: byDay.map((r) => ({ ...r, estCostUsd: num(r.estCostUsd) })),
    }
  })
}
