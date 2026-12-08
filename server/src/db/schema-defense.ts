// Resume Defense claims and admin tables (owned by the defense/admin agent).
import { index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { interviews, questions, resumes, users } from './schema.js'

/** A claim extracted from a resume version's project/experience bullets. */
export const resumeClaims = pgTable('resume_claims', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  resumeId: uuid('resume_id').notNull().references(() => resumes.id, { onDelete: 'cascade' }),
  section: text('section').notNull(), // project | experience
  project: text('project').notNull(), // project title or role heading the claim sits under
  text: text('text').notNull(),
  status: text('status').notNull().default('unassessed'), // demonstrated | partial | insufficient | unassessed
  angles: jsonb('angles').$type<string[]>().notNull().default([]),
  evidenceQuote: text('evidence_quote'),
  evidenceTurnId: uuid('evidence_turn_id'),
  lastAssessedAt: timestamp('last_assessed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('claims_user_idx').on(t.userId), uniqueIndex('claims_resume_text_idx').on(t.resumeId, t.text)])

/** Which claims a Resume Defense interview targets. */
export const defenseInterviews = pgTable('defense_interviews', {
  interviewId: uuid('interview_id').primaryKey().references(() => interviews.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  claimIds: jsonb('claim_ids').$type<string[]>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Admin question review history: status transitions with a comment. */
export const questionReviews = pgTable('question_reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  questionId: uuid('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  adminId: uuid('admin_id').references(() => users.id, { onDelete: 'set null' }),
  fromStatus: text('from_status').notNull(),
  toStatus: text('to_status').notNull(),
  comment: text('comment').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('question_reviews_q_idx').on(t.questionId)])
