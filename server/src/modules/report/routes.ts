import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { interviewTurns, interviews, knowledgeGaps, learningTasks, reassessments, reports } from '../../db/schema.js'
import { rules } from '../../domain/plans.js'
import type { InterviewType } from '../../domain/rubric.js'
import { requireUser } from '../../lib/auth.js'
import { getEntitlements } from '../../lib/entitlements.js'
import { AppError, notFound, planLimit } from '../../lib/errors.js'
import { idParam, parse } from '../../lib/validate.js'
import { runAI } from '../../ai/run.js'
import { notify } from '../notifications.js'
import { EvalOut } from '../../ai/schemas.js'
import { evaluatePrompt } from '../../ai/prompts.js'
import { askedQuestionIds, endInterview, interviewState, loadOwnedInterview, loadTurns } from '../interview.js'
import { buildEvaluation, type DimensionResult } from './evaluate.js'
import { updateClaimsAfterReport } from '../defense.js'

type Report = typeof reports.$inferSelect

/** URL slug for a learning topic (gap subtopic). Mirrored in src/lib/api.ts. */
export const topicSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

/** Free plan gets the basic report: overall score plus feedback on 3 answers. */
function shapeReport(r: Report, level: 'basic' | 'full') {
  if (level === 'full') return { ...r, level }
  return {
    id: r.id, interviewId: r.interviewId, type: r.type, overall: r.overall, summary: r.summary, createdAt: r.createdAt,
    answerFeedback: (r.answerFeedback as unknown[]).slice(0, 3), level,
  }
}

export async function reportRoutes(app: FastifyInstance) {
  const deps = app.deps
  const { db } = deps

  app.post('/interviews/:id/finish', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req) => {
    const u = requireUser(req)
    let iv = await loadOwnedInterview(db, u.id, parse(idParam, req.params).id)
    const { ent } = await getEntitlements(db, u.id)
    const [existing] = await db.select().from(reports).where(eq(reports.interviewId, iv.id))
    if (existing) return { report: shapeReport(existing, ent.report) }
    if (iv.status === 'created' || iv.status === 'abandoned') throw new AppError(409, 'invalid_state', `Interview is ${iv.status}`)
    const turns = (await loadTurns(db, iv.id)).filter((t) => t.answer)
    if (!turns.length) {
      await endInterview(db, iv, 'abandoned')
      throw new AppError(409, 'no_answers', 'No answers were given, so there is nothing to evaluate.')
    }
    // Stop the clock first (decides usage), then evaluate. If evaluation fails, finish can be retried.
    if (iv.status !== 'completed') iv = await endInterview(db, iv, 'completed')
    const type = iv.type as InterviewType
    const { data, model } = await runAI(deps, { userId: u.id, interviewId: iv.id }, EvalOut, {
      task: 'evaluate',
      ...evaluatePrompt(type, turns.map((t) => ({ id: t.id, question: t.question, answer: t.answer, kind: t.kind, topic: t.topic }))),
    })
    const ev = buildEvaluation(type, data, new Map(turns.map((t) => [t.id, t.answer])))
    const report = await db.transaction(async (tx) => {
      const [r] = await tx.insert(reports).values({
        userId: u.id, interviewId: iv.id, type, overall: ev.overall, dimensions: ev.dimensions, answerFeedback: ev.answerFeedback,
        summary: ev.summary, missingConcepts: ev.missingConcepts, droppedClaims: ev.droppedClaims, model,
      }).returning()
      for (const m of ev.missingConcepts) {
        const [g] = await tx.insert(knowledgeGaps).values({
          userId: u.id, reportId: r.id, turnId: m.turnId, subject: m.subject, competency: m.competency, subtopic: m.subtopic, severity: m.severity,
        }).returning()
        await tx.insert(learningTasks).values([
          { userId: u.id, gapId: g.id, title: `Study: ${m.subtopic} (${m.subject})`, kind: 'study' },
          { userId: u.id, gapId: g.id, title: `Practice: explain ${m.subtopic} aloud in 2 minutes`, kind: 'practice' },
        ])
      }
      if (iv.isReassessment && iv.parentReportId) {
        // Gaps from the parent report that were not raised again are closed.
        const again = new Set(ev.missingConcepts.map((m) => m.subtopic.toLowerCase()))
        const parentGaps = await tx.select().from(knowledgeGaps).where(and(eq(knowledgeGaps.reportId, iv.parentReportId), eq(knowledgeGaps.userId, u.id)))
        for (const g of parentGaps) if (!again.has(g.subtopic.toLowerCase())) await tx.update(knowledgeGaps).set({ status: 'closed' }).where(eq(knowledgeGaps.id, g.id))
      }
      return r
    })
    if (type === 'Resume Defense') {
      // Claim statuses and angles follow the report; a failure here must not lose the report.
      try { await updateClaimsAfterReport(deps, u.id, iv.id, turns) } catch (err) { req.log.warn({ err }, 'defense claim update failed') }
    }
    const link = `/app/interviews/${iv.id}/report`
    await notify(db, u.id, 'report_ready', 'Your interview report is ready', `${type} interview scored ${report.overall}.`, link)
    if (ev.missingConcepts.length) await notify(db, u.id, 'learning_tasks', 'New learning tasks and a reassessment', `${ev.missingConcepts.length} gap${ev.missingConcepts.length === 1 ? '' : 's'} found. Learning tasks are due and a reassessment is ready.`, link)
    return { report: shapeReport(report, ent.report) }
  })

  app.get('/reports/:id', async (req) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const [r] = await db.select().from(reports).where(and(eq(reports.id, id), eq(reports.userId, u.id)))
    if (!r) throw notFound('Report')
    const { ent } = await getEntitlements(db, u.id)
    const gaps = await db.select().from(knowledgeGaps).where(eq(knowledgeGaps.reportId, r.id))
    return { report: shapeReport(r, ent.report), gaps }
  })

  app.post('/reports/:id/reassess', async (req, reply) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const [r] = await db.select().from(reports).where(and(eq(reports.id, id), eq(reports.userId, u.id)))
    if (!r) throw notFound('Report')
    const { tier, ent } = await getEntitlements(db, u.id)
    if (!ent.reassessment) throw new AppError(402, 'reassessment_locked', `Reassessments are not included in the ${tier} plan.`)
    const gaps = await db.select().from(knowledgeGaps).where(and(eq(knowledgeGaps.reportId, r.id), eq(knowledgeGaps.status, 'open')))
    if (!gaps.length) throw new AppError(409, 'no_gaps', 'This report has no open knowledge gaps to reassess.')
    const parent = await loadOwnedInterview(db, u.id, r.interviewId)
    const [iv] = await db.insert(interviews).values({
      userId: u.id, type: parent.type, difficulty: parent.difficulty, durationMinutes: rules.reassessmentMinutes, mode: parent.mode === 'video' ? 'voice' : parent.mode,
      jdId: parent.jdId, resumeId: parent.resumeId, focusAreas: [...new Set(gaps.map((g) => g.subtopic))].slice(0, 10),
      isReassessment: true, parentReportId: r.id, countsTowardUsage: false,
      excludedQuestionIds: await askedQuestionIds(db, u.id), maxQuestions: rules.reassessmentQuestions,
    }).returning()
    await db.insert(reassessments).values({ userId: u.id, reportId: r.id, interviewId: iv.id })
    reply.code(201)
    return interviewState(db, iv)
  })

  app.get('/learning/gaps', async (req) => {
    const u = requireUser(req)
    const q = parse(z.object({ status: z.enum(['open', 'closed']).optional() }), req.query)
    const rows = await db.select().from(knowledgeGaps)
      .where(and(eq(knowledgeGaps.userId, u.id), q.status ? eq(knowledgeGaps.status, q.status) : undefined)).orderBy(desc(knowledgeGaps.createdAt))
    return { gaps: rows }
  })

  app.get('/learning/tasks', async (req) => {
    const u = requireUser(req)
    const { tier, ent } = await getEntitlements(db, u.id)
    if (!ent.learningPlan) throw planLimit(`The learning plan is not included in the ${tier} plan.`)
    const rows = await db.select().from(learningTasks).where(eq(learningTasks.userId, u.id)).orderBy(desc(learningTasks.createdAt))
    return { tasks: rows }
  })

  /** One topic of the learning plan, built only from this user's gaps (and tasks on plans that include them). */
  app.get('/learning/topics/:slug', async (req) => {
    const u = requireUser(req)
    const { slug } = parse(z.object({ slug: z.string().min(1).max(120) }), req.params)
    const all = await db.select().from(knowledgeGaps).where(eq(knowledgeGaps.userId, u.id)).orderBy(desc(knowledgeGaps.createdAt))
    const gaps = all.filter((g) => topicSlug(g.subtopic) === slug)
    if (!gaps.length) throw notFound('Topic')
    const { ent } = await getEntitlements(db, u.id)
    const turnIds = gaps.map((g) => g.turnId).filter((x): x is string => !!x)
    const turns = turnIds.length ? await db.select({ id: interviewTurns.id, question: interviewTurns.question, interviewId: interviewTurns.interviewId }).from(interviewTurns).where(inArray(interviewTurns.id, turnIds)) : []
    const byTurn = new Map(turns.map((t) => [t.id, t]))
    const reportRows = await db.select({ id: reports.id, interviewId: reports.interviewId, type: reports.type, createdAt: reports.createdAt }).from(reports)
      .where(and(eq(reports.userId, u.id), inArray(reports.id, [...new Set(gaps.map((g) => g.reportId))])))
    const byReport = new Map(reportRows.map((r) => [r.id, r]))
    const tasks = ent.learningPlan
      ? await db.select().from(learningTasks).where(and(eq(learningTasks.userId, u.id), inArray(learningTasks.gapId, gaps.map((g) => g.id))))
      : null
    const rank = { high: 0, medium: 1, low: 2 } as Record<string, number>
    return {
      topic: {
        slug, subtopic: gaps[0].subtopic, subject: gaps[0].subject, competency: gaps[0].competency,
        severity: [...gaps].sort((a, b) => rank[a.severity] - rank[b.severity])[0].severity,
        status: gaps.some((g) => g.status === 'open') ? 'open' : 'closed',
      },
      gaps: gaps.map((g) => ({
        ...g, question: g.turnId ? byTurn.get(g.turnId)?.question ?? null : null,
        interviewId: byReport.get(g.reportId)?.interviewId ?? null, reportType: byReport.get(g.reportId)?.type ?? null, reportDate: byReport.get(g.reportId)?.createdAt ?? null,
      })),
      tasks, tasksLocked: !ent.learningPlan, reassessment: ent.reassessment,
    }
  })

  app.patch('/learning/tasks/:id', async (req) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const body = parse(z.object({ status: z.enum(['todo', 'done']) }), req.body)
    const [t] = await db.update(learningTasks).set({ status: body.status }).where(and(eq(learningTasks.id, id), eq(learningTasks.userId, u.id))).returning()
    if (!t) throw notFound('Task')
    return { task: t }
  })

  app.get('/progress', async (req) => {
    const u = requireUser(req)
    const rows = await db.select().from(reports).where(eq(reports.userId, u.id)).orderBy(asc(reports.createdAt))
    const { ent } = await getEntitlements(db, u.id)
    const overall = rows.map((r) => ({ reportId: r.id, type: r.type, date: r.createdAt, score: r.overall }))
    // Basic report plans never receive per-dimension scores (same gate as GET /reports/:id).
    if (ent.report === 'basic') return { overall, competencies: {}, dimensionsLocked: true }
    const competencies: Record<string, { name: string; points: { reportId: string; type: string; date: Date; score: number }[]; latest: number | null; average: number | null }> = {}
    for (const r of rows) {
      for (const d of r.dimensions as DimensionResult[]) {
        if (!d.assessed || d.score === null) continue
        competencies[d.key] ??= { name: d.name, points: [], latest: null, average: null }
        competencies[d.key].points.push({ reportId: r.id, type: r.type, date: r.createdAt, score: d.score })
      }
    }
    for (const c of Object.values(competencies)) {
      c.latest = c.points[c.points.length - 1]?.score ?? null
      c.average = c.points.length ? Math.round(c.points.reduce((s, p) => s + p.score, 0) / c.points.length) : null
    }
    return { overall, competencies, dimensionsLocked: false }
  })

  app.get('/progress/history', async (req) => {
    const u = requireUser(req)
    const rows = await db.select({
      interviewId: interviews.id, type: interviews.type, status: interviews.status, isReassessment: interviews.isReassessment,
      createdAt: interviews.createdAt, activeSeconds: interviews.activeSeconds, countsTowardUsage: interviews.countsTowardUsage,
      reportId: reports.id, overall: reports.overall,
    }).from(interviews).leftJoin(reports, eq(reports.interviewId, interviews.id))
      .where(eq(interviews.userId, u.id)).orderBy(desc(interviews.createdAt))
    return { history: rows }
  })
}
