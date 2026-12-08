import { sql } from 'drizzle-orm'
import {
  boolean, doublePrecision, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core'

const id = () => uuid('id').primaryKey().defaultRandom()
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const userRef = () => uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' })

export const users = pgTable('users', {
  id: id(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('user'), // 'user' | 'admin'
  deletionRequestedAt: timestamp('deletion_requested_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('users_email_idx').on(t.email)])

export const sessions = pgTable('sessions', {
  id: id(),
  userId: userRef(),
  tokenHash: text('token_hash').notNull(),
  userAgent: text('user_agent'),
  ip: text('ip'),
  createdAt: createdAt(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (t) => [uniqueIndex('sessions_token_idx').on(t.tokenHash), index('sessions_user_idx').on(t.userId)])

export const profiles = pgTable('profiles', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  fullName: text('full_name'),
  targetRole: text('target_role'),
  graduationYear: integer('graduation_year'),
  experienceLevel: text('experience_level'),
  preferences: jsonb('preferences').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const subscriptions = pgTable('subscriptions', {
  id: id(),
  userId: userRef(),
  tier: text('tier').notNull(), // 'Pro' | 'Placement Pass'
  status: text('status').notNull(), // 'active' | 'cancelled' | 'expired'
  provider: text('provider').notNull().default('manual'),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
  createdAt: createdAt(),
})

export const resumes = pgTable('resumes', {
  id: id(),
  userId: userRef(),
  name: text('name').notNull(),
  version: integer('version').notNull(),
  isActive: boolean('is_active').notNull().default(false),
  originalFilename: text('original_filename').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  storageKey: text('storage_key').notNull(),
  text: text('text').notNull(),
  parsed: jsonb('parsed').notNull(),
  ats: jsonb('ats').notNull(),
  createdAt: createdAt(),
}, (t) => [index('resumes_user_idx').on(t.userId)])

export const jobDescriptions = pgTable('job_descriptions', {
  id: id(),
  userId: userRef(),
  title: text('title'),
  text: text('text').notNull(),
  parsed: jsonb('parsed').notNull(),
  createdAt: createdAt(),
}, (t) => [index('jd_user_idx').on(t.userId)])

export const jdMatches = pgTable('jd_matches', {
  id: id(),
  userId: userRef(),
  jdId: uuid('jd_id').notNull().references(() => jobDescriptions.id, { onDelete: 'cascade' }),
  resumeId: uuid('resume_id').notNull().references(() => resumes.id, { onDelete: 'cascade' }),
  matchPercent: integer('match_percent').notNull(),
  result: jsonb('result').notNull(),
  createdAt: createdAt(),
})

export const questions = pgTable('questions', {
  id: id(),
  text: text('text').notNull(),
  type: text('type').notNull(), // InterviewType
  subject: text('subject').notNull(),
  competency: text('competency').notNull(),
  topic: text('topic').notNull(),
  difficulty: text('difficulty').notNull(), // easy | medium | hard
  status: text('status').notNull().default('draft'), // draft | in_review | approved | retired
  source: text('source').notNull().default('curated'),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('questions_fts_idx').using('gin', sql`to_tsvector('english', ${t.text} || ' ' || ${t.subject} || ' ' || ${t.topic} || ' ' || ${t.competency})`),
  uniqueIndex('questions_text_idx').on(t.text),
])

export const interviews = pgTable('interviews', {
  id: id(),
  userId: userRef(),
  type: text('type').notNull(),
  difficulty: text('difficulty').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  mode: text('mode').notNull(), // voice | text | video
  jdId: uuid('jd_id').references(() => jobDescriptions.id, { onDelete: 'set null' }),
  resumeId: uuid('resume_id').references(() => resumes.id, { onDelete: 'set null' }),
  focusAreas: jsonb('focus_areas').notNull(),
  recording: boolean('recording').notNull().default(false),
  status: text('status').notNull().default('created'), // created | in_progress | paused | completed | abandoned
  isReassessment: boolean('is_reassessment').notNull().default(false),
  parentReportId: uuid('parent_report_id'),
  excludedQuestionIds: jsonb('excluded_question_ids').notNull(),
  maxQuestions: integer('max_questions').notNull(),
  plan: jsonb('plan'),
  activeSeconds: integer('active_seconds').notNull().default(0),
  segmentStartedAt: timestamp('segment_started_at', { withTimezone: true }),
  startedAt: timestamp('started_at', { withTimezone: true }),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  countsTowardUsage: boolean('counts_toward_usage').notNull().default(true),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('interviews_user_idx').on(t.userId)])

export const interviewTurns = pgTable('interview_turns', {
  id: id(),
  interviewId: uuid('interview_id').notNull().references(() => interviews.id, { onDelete: 'cascade' }),
  idx: integer('idx').notNull(),
  questionId: uuid('question_id').references(() => questions.id, { onDelete: 'set null' }),
  question: text('question').notNull(),
  kind: text('kind').notNull(), // fresh | follow_up
  reason: text('reason').notNull(),
  topic: text('topic'),
  answer: text('answer'),
  askedAt: createdAt(),
  answeredAt: timestamp('answered_at', { withTimezone: true }),
}, (t) => [uniqueIndex('turns_interview_idx').on(t.interviewId, t.idx)])

export const reports = pgTable('reports', {
  id: id(),
  userId: userRef(),
  interviewId: uuid('interview_id').notNull().references(() => interviews.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  overall: integer('overall').notNull(),
  dimensions: jsonb('dimensions').notNull(),
  answerFeedback: jsonb('answer_feedback').notNull(),
  summary: text('summary').notNull(),
  missingConcepts: jsonb('missing_concepts').notNull(),
  droppedClaims: integer('dropped_claims').notNull().default(0),
  model: text('model').notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('reports_interview_idx').on(t.interviewId)])

export const knowledgeGaps = pgTable('knowledge_gaps', {
  id: id(),
  userId: userRef(),
  reportId: uuid('report_id').notNull().references(() => reports.id, { onDelete: 'cascade' }),
  turnId: uuid('turn_id'),
  subject: text('subject').notNull(),
  competency: text('competency').notNull(),
  subtopic: text('subtopic').notNull(),
  severity: text('severity').notNull(),
  status: text('status').notNull().default('open'), // open | closed
  createdAt: createdAt(),
})

export const learningTasks = pgTable('learning_tasks', {
  id: id(),
  userId: userRef(),
  gapId: uuid('gap_id').notNull().references(() => knowledgeGaps.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  kind: text('kind').notNull(), // study | practice
  status: text('status').notNull().default('todo'), // todo | done
  createdAt: createdAt(),
})

export const reassessments = pgTable('reassessments', {
  id: id(),
  userId: userRef(),
  reportId: uuid('report_id').notNull().references(() => reports.id, { onDelete: 'cascade' }),
  interviewId: uuid('interview_id').notNull().references(() => interviews.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
})

/** Product metering: resume analyses, JD matches. */
export const usageEvents = pgTable('usage_events', {
  id: id(),
  userId: userRef(),
  kind: text('kind').notNull(), // resume_analysis | jd_match
  createdAt: createdAt(),
})

export const aiUsageEvents = pgTable('ai_usage_events', {
  id: id(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  interviewId: uuid('interview_id'),
  task: text('task').notNull(),
  model: text('model').notNull(),
  inputTokens: integer('input_tokens').notNull(),
  outputTokens: integer('output_tokens').notNull(),
  estCostUsd: doublePrecision('est_cost_usd').notNull(),
  latencyMs: integer('latency_ms').notNull(),
  ok: boolean('ok').notNull(),
  createdAt: createdAt(),
})

export const auditLog = pgTable('audit_log', {
  id: id(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  meta: jsonb('meta'),
  createdAt: createdAt(),
})
