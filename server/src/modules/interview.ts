import { and, asc, desc, eq, inArray, isNotNull } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import type { Db } from '../db/client.js'
import { interviewTurns, interviews, jobDescriptions, knowledgeGaps, profiles, reports, resumes } from '../db/schema.js'
import { interviewTypes, type InterviewType } from '../domain/rubric.js'
import { rules } from '../domain/plans.js'
import { requireUser } from '../lib/auth.js'
import { getEntitlements, interviewsUsed } from '../lib/entitlements.js'
import { AppError, notFound, planLimit } from '../lib/errors.js'
import { defenseClaimsFor, resumeDefenseLocked } from './defense.js'
import { idParam, parse } from '../lib/validate.js'
import type { AppDeps } from '../lib/context.js'
import { runAI } from '../ai/run.js'
import { StartOut, TurnOut, type QuestionOut } from '../ai/schemas.js'
import { outlineStatus, sameTopic, startPrompt, turnPrompt, type InterviewContext } from '../ai/prompts.js'
import { retrieveQuestions } from '../ai/retrieval.js'
import type { ParsedJD } from './jd.js'
import type { ParsedResume } from './resume/parse.js'

type Interview = typeof interviews.$inferSelect

export const CreateInterview = z.object({
  type: z.enum(interviewTypes as [InterviewType, ...InterviewType[]]),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  durationMinutes: z.number().int().min(5).max(60),
  mode: z.enum(['voice', 'text', 'video']).default('voice'),
  jdId: z.uuid().nullable().optional(),
  resumeId: z.uuid().nullable().optional(),
  focusAreas: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
  recording: z.boolean().optional(),
})

export const maxQuestionsFor = (minutes: number) => Math.max(3, Math.round(minutes / 4))

export function activeSecondsNow(iv: Interview, now = new Date()) {
  const seg = iv.status === 'in_progress' && iv.segmentStartedAt ? Math.floor((now.getTime() - iv.segmentStartedAt.getTime()) / 1000) : 0
  return iv.activeSeconds + Math.max(0, seg)
}

export async function loadOwnedInterview(db: Db, userId: string, id: string) {
  const [iv] = await db.select().from(interviews).where(and(eq(interviews.id, id), eq(interviews.userId, userId)))
  if (!iv) throw notFound('Interview')
  return iv
}

export async function loadTurns(db: Db, interviewId: string) {
  return db.select().from(interviewTurns).where(eq(interviewTurns.interviewId, interviewId)).orderBy(asc(interviewTurns.idx))
}

/** Text mode: time from the first question being asked to the last answer, from turn timestamps. */
export function textActiveSeconds(turns: { askedAt: Date; answeredAt: Date | null }[]) {
  const first = turns[0]?.askedAt
  const answered = turns.filter((t) => t.answeredAt).map((t) => t.answeredAt!.getTime())
  if (!first || !answered.length) return 0
  return Math.max(0, Math.round((Math.max(...answered) - first.getTime()) / 1000))
}

/** Ends an interview and decides whether it uses an interview credit (short-session rule uses the recorded active time). */
export async function endInterview(db: Db, iv: Interview, status: 'completed' | 'abandoned') {
  let secs = activeSecondsNow(iv)
  if (iv.mode === 'text') {
    // Turn timestamps are the record of real activity in text mode; pauses are excluded by capping at the clock.
    const span = textActiveSeconds(await loadTurns(db, iv.id))
    if (span > 0) secs = secs > 0 ? Math.min(span, secs) : span
  }
  const counts = !iv.isReassessment && secs >= rules.shortSessionMinutes * 60
  const [row] = await db.update(interviews).set({
    status, activeSeconds: secs, segmentStartedAt: null, endedAt: new Date(), countsTowardUsage: counts, updatedAt: new Date(),
  }).where(eq(interviews.id, iv.id)).returning()
  return row
}

async function buildContext(db: Db, iv: Interview): Promise<InterviewContext> {
  const [profile] = await db.select({ targetRole: profiles.targetRole }).from(profiles).where(eq(profiles.userId, iv.userId))
  let resume: ParsedResume | null = null
  if (iv.resumeId) {
    const [r] = await db.select({ parsed: resumes.parsed }).from(resumes).where(and(eq(resumes.id, iv.resumeId), eq(resumes.userId, iv.userId)))
    resume = (r?.parsed as ParsedResume) ?? null
  }
  let jd: ParsedJD | null = null
  if (iv.jdId) {
    const [j] = await db.select({ parsed: jobDescriptions.parsed }).from(jobDescriptions).where(and(eq(jobDescriptions.id, iv.jdId), eq(jobDescriptions.userId, iv.userId)))
    jd = (j?.parsed as ParsedJD) ?? null
  }
  const gaps = await db.select().from(knowledgeGaps).where(and(eq(knowledgeGaps.userId, iv.userId), eq(knowledgeGaps.status, 'open'))).orderBy(desc(knowledgeGaps.createdAt)).limit(30)
  const rank = { high: 0, medium: 1, low: 2 } as Record<string, number>
  const weak = gaps.sort((a, b) => rank[a.severity] - rank[b.severity]).slice(0, 10)
  return {
    type: iv.type, difficulty: iv.difficulty, durationMinutes: iv.durationMinutes, maxQuestions: iv.maxQuestions,
    focusAreas: iv.focusAreas as string[], targetRole: profile?.targetRole ?? null,
    resume: resume ? { skills: resume.skills, projects: resume.projects, bullets: resume.bullets } : null,
    jd: jd ? { role: jd.role, required: jd.required, preferred: jd.preferred, experience: jd.experience?.text ?? null } : null,
    weakAreas: weak.map((g) => ({ subject: g.subject, subtopic: g.subtopic, severity: g.severity })),
    isReassessment: iv.isReassessment,
    defenseClaims: iv.type === 'Resume Defense' ? await defenseClaimsFor(db, iv.id) : undefined,
  }
}

async function bankFor(db: Db, iv: Interview, ctx: InterviewContext, askedIds: string[]) {
  const terms = [
    ...ctx.focusAreas, ...ctx.weakAreas.map((w) => `${w.subject} ${w.subtopic}`),
    ...(ctx.jd ? [...ctx.jd.required, ...ctx.jd.preferred] : []), ...(ctx.resume?.skills.slice(0, 12) ?? []),
  ]
  return retrieveQuestions(db, { terms, type: iv.type, exclude: [...(iv.excludedQuestionIds as string[]), ...askedIds], limit: 6 })
}

async function insertTurn(db: Db, iv: Interview, idx: number, q: QuestionOut, bankIds: Set<string>) {
  const [t] = await db.insert(interviewTurns).values({
    interviewId: iv.id, idx, question: q.question.trim(), kind: q.kind, reason: q.reason, topic: q.topic,
    // Only accept bank ids that were actually retrieved for this prompt.
    questionId: q.bankQuestionId && bankIds.has(q.bankQuestionId) ? q.bankQuestionId : null,
  }).returning()
  return t
}

function publicTurn(t: typeof interviewTurns.$inferSelect) {
  return { id: t.id, idx: t.idx, question: t.question, kind: t.kind, reason: t.reason, topic: t.topic, answer: t.answer, askedAt: t.askedAt, answeredAt: t.answeredAt }
}

export async function interviewState(db: Db, iv: Interview) {
  const turns = await loadTurns(db, iv.id)
  const last = turns[turns.length - 1]
  const [report] = await db.select({ id: reports.id }).from(reports).where(eq(reports.interviewId, iv.id))
  return {
    interview: { ...iv, activeSeconds: activeSecondsNow(iv) },
    turns: turns.map(publicTurn),
    currentQuestion: last && last.answer === null ? publicTurn(last) : null,
    reportId: report?.id ?? null,
  }
}

/** Validates plan limits and ownership, then creates the interview row. Shared with Resume Defense. */
export async function createInterview(db: Db, userId: string, body: z.infer<typeof CreateInterview>) {
  const u = { id: userId }
  const { tier, ent } = await getEntitlements(db, u.id)
  if (body.mode === 'video' && !ent.video) throw planLimit(`Video interviews are not included in the ${tier} plan.`)
  if (body.type === 'Resume Defense' && !ent.resumeDefense) throw resumeDefenseLocked(tier)
  if (body.durationMinutes > ent.maxMinutes) throw planLimit(`${tier} plan sessions are limited to ${ent.maxMinutes} minutes.`)
  const used = await interviewsUsed(db, u.id)
  if (used >= ent.interviewsPerMonth) throw planLimit(`${tier} plan includes ${ent.interviewsPerMonth} interviews per month. Upgrade or wait for next month.`)
  if (body.jdId) {
    const [j] = await db.select({ id: jobDescriptions.id }).from(jobDescriptions).where(and(eq(jobDescriptions.id, body.jdId), eq(jobDescriptions.userId, u.id)))
    if (!j) throw notFound('Job description')
  }
  let resumeId = body.resumeId ?? null
  if (resumeId) {
    const [r] = await db.select({ id: resumes.id }).from(resumes).where(and(eq(resumes.id, resumeId), eq(resumes.userId, u.id)))
    if (!r) throw notFound('Resume')
  } else {
    const [r] = await db.select({ id: resumes.id }).from(resumes).where(and(eq(resumes.userId, u.id), eq(resumes.isActive, true)))
    resumeId = r?.id ?? null
  }
  if (body.type === 'Resume Defense' && !resumeId) throw new AppError(400, 'resume_required', 'Upload a resume before starting Resume Defense.')
  const [profile] = await db.select({ preferences: profiles.preferences }).from(profiles).where(eq(profiles.userId, u.id))
  const recording = body.recording ?? (profile?.preferences as { recordingDefault?: string })?.recordingDefault === 'on'
  const [iv] = await db.insert(interviews).values({
    userId: u.id, type: body.type, difficulty: body.difficulty, durationMinutes: body.durationMinutes, mode: body.mode,
    jdId: body.jdId ?? null, resumeId, focusAreas: body.focusAreas, recording, excludedQuestionIds: [],
    maxQuestions: maxQuestionsFor(body.durationMinutes),
  }).returning()
  return { iv, used: used + 1, limit: ent.interviewsPerMonth }
}

export async function interviewRoutes(app: FastifyInstance) {
  const deps: AppDeps = app.deps
  const { db } = deps
  const aiLimit = { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }

  app.post('/interviews', async (req, reply) => {
    const u = requireUser(req)
    const body = parse(CreateInterview, req.body)
    const { iv, used, limit } = await createInterview(db, u.id, body)
    reply.code(201)
    return { interview: iv, usage: { used, limit } }
  })

  app.get('/interviews', async (req) => {
    const u = requireUser(req)
    const rows = await db.select({
      id: interviews.id, type: interviews.type, difficulty: interviews.difficulty, durationMinutes: interviews.durationMinutes,
      mode: interviews.mode, status: interviews.status, isReassessment: interviews.isReassessment, activeSeconds: interviews.activeSeconds,
      countsTowardUsage: interviews.countsTowardUsage, createdAt: interviews.createdAt, endedAt: interviews.endedAt,
      reportId: reports.id, overall: reports.overall,
    }).from(interviews).leftJoin(reports, eq(reports.interviewId, interviews.id))
      .where(eq(interviews.userId, u.id)).orderBy(desc(interviews.createdAt))
    return { interviews: rows }
  })

  app.get('/interviews/:id', async (req) => {
    const u = requireUser(req)
    const iv = await loadOwnedInterview(db, u.id, parse(idParam, req.params).id)
    return interviewState(db, iv)
  })

  app.post('/interviews/:id/start', aiLimit, async (req) => {
    const u = requireUser(req)
    const iv = await loadOwnedInterview(db, u.id, parse(idParam, req.params).id)
    if (iv.status !== 'created') {
      if (iv.status === 'in_progress' || iv.status === 'paused') return interviewState(db, iv) // recovery: already started
      throw new AppError(409, 'invalid_state', `Interview is ${iv.status}`)
    }
    const ctx = await buildContext(db, iv)
    const bank = await bankFor(db, iv, ctx, [])
    const { data } = await runAI(deps, { userId: u.id, interviewId: iv.id }, StartOut, { task: 'interview_start', ...startPrompt(ctx, bank) })
    await insertTurn(db, iv, 0, data.first, new Set(bank.map((b) => b.id)))
    const now = new Date()
    const [row] = await db.update(interviews).set({ status: 'in_progress', plan: data.plan, startedAt: now, segmentStartedAt: now, updatedAt: now })
      .where(eq(interviews.id, iv.id)).returning()
    return interviewState(db, row)
  })

  app.post('/interviews/:id/answer', aiLimit, async (req) => {
    const u = requireUser(req)
    const iv = await loadOwnedInterview(db, u.id, parse(idParam, req.params).id)
    const body = parse(z.object({ answer: z.string().trim().min(1).max(8000) }), req.body)
    if (iv.status !== 'in_progress') throw new AppError(409, 'invalid_state', iv.status === 'paused' ? 'Resume the interview first' : `Interview is ${iv.status}`)
    let turns = await loadTurns(db, iv.id)
    const last = turns[turns.length - 1]
    if (!last) throw new AppError(409, 'invalid_state', 'Interview has not started')
    if (last.answer === null) {
      // Persist the answer before calling the AI so the session can be recovered if that call fails.
      await db.update(interviewTurns).set({ answer: body.answer, answeredAt: new Date() }).where(eq(interviewTurns.id, last.id))
      turns = await loadTurns(db, iv.id)
    }
    const outOfTime = activeSecondsNow(iv) >= iv.durationMinutes * 60
    let done = turns.length >= iv.maxQuestions || outOfTime
    if (!done) {
      const ctx = await buildContext(db, iv)
      const asked = turns.map((t) => t.questionId).filter((x): x is string => !!x)
      const bank = await bankFor(db, iv, ctx, asked)
      const transcript = turns.map((t) => ({ id: t.id, question: t.question, answer: t.answer, kind: t.kind, topic: t.topic }))
      const ask = (extra?: string) => runAI(deps, { userId: u.id, interviewId: iv.id }, TurnOut, { task: 'interview_turn', ...turnPrompt(ctx, bank, iv.plan, transcript, extra) })
      let { data } = await ask()
      // Breadth: once a topic has had MAX_FOLLOW_UPS_PER_TOPIC follow-ups, the next question must move on. Retry once if the model ignores that.
      const outline = outlineStatus(iv.plan, ctx.jd?.required ?? [], transcript)
      if (outline.mustMove && data.next && (data.next.kind === 'follow_up' || sameTopic(data.next.topic, outline.currentTopic))) {
        ;({ data } = await ask(`Your previous reply stayed on "${outline.currentTopic}". Ask a fresh question on ${outline.uncovered[0] ?? 'a different topic'} instead.\n`))
      }
      if (data.done || !data.next) done = true
      else await insertTurn(db, iv, turns.length, data.next, new Set(bank.map((b) => b.id)))
    }
    await db.update(interviews).set({ updatedAt: new Date() }).where(eq(interviews.id, iv.id))
    const state = await interviewState(db, (await loadOwnedInterview(db, u.id, iv.id)))
    return { ...state, done }
  })

  app.post('/interviews/:id/pause', async (req) => {
    const u = requireUser(req)
    const iv = await loadOwnedInterview(db, u.id, parse(idParam, req.params).id)
    if (iv.status !== 'in_progress') throw new AppError(409, 'invalid_state', `Interview is ${iv.status}`)
    const [row] = await db.update(interviews).set({ status: 'paused', activeSeconds: activeSecondsNow(iv), segmentStartedAt: null, updatedAt: new Date() })
      .where(eq(interviews.id, iv.id)).returning()
    return interviewState(db, row)
  })

  app.post('/interviews/:id/resume', async (req) => {
    const u = requireUser(req)
    const iv = await loadOwnedInterview(db, u.id, parse(idParam, req.params).id)
    if (iv.status !== 'paused') throw new AppError(409, 'invalid_state', `Interview is ${iv.status}`)
    const [row] = await db.update(interviews).set({ status: 'in_progress', segmentStartedAt: new Date(), updatedAt: new Date() })
      .where(eq(interviews.id, iv.id)).returning()
    return interviewState(db, row)
  })

  app.post('/interviews/:id/abandon', async (req) => {
    const u = requireUser(req)
    const iv = await loadOwnedInterview(db, u.id, parse(idParam, req.params).id)
    if (iv.status === 'completed' || iv.status === 'abandoned') throw new AppError(409, 'invalid_state', `Interview is ${iv.status}`)
    return interviewState(db, await endInterview(db, iv, 'abandoned'))
  })
}

/** Bank question ids already asked to this user (for reassessment exclusion). */
export async function askedQuestionIds(db: Db, userId: string) {
  const ivs = await db.select({ id: interviews.id }).from(interviews).where(eq(interviews.userId, userId))
  if (!ivs.length) return []
  const rows = await db.select({ q: interviewTurns.questionId }).from(interviewTurns)
    .where(and(inArray(interviewTurns.interviewId, ivs.map((i) => i.id)), isNotNull(interviewTurns.questionId)))
  return [...new Set(rows.map((r) => r.q!))]
}
