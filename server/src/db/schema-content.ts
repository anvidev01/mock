// Content, practice, notifications, bookmarks tables (owned by the content agent).
import { sql } from 'drizzle-orm'
import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { questions, users } from './schema.js'

const id = () => uuid('id').primaryKey().defaultRandom()
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const userRef = () => uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' })

/** Practice metadata for a bank question (1:1 with questions). Questions without a row still list, with defaults. */
export const questionMeta = pgTable('question_meta', {
  questionId: uuid('question_id').primaryKey().references(() => questions.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull(),
  title: text('title').notNull(),
  bankSubject: text('bank_subject').notNull(), // DSA | OOP | DBMS | OS | CN | Backend | System design | HR | Behavioural
  practiceType: text('practice_type').notNull(), // Conceptual | Coding | Scenario | Behavioural
  companies: jsonb('companies').notNull(),
  tags: jsonb('tags').notNull(),
  outline: jsonb('outline').notNull(),
  /** Coding problems only: statement, examples, constraints, hints, starter code, sample cases. */
  problem: jsonb('problem'),
}, (t) => [uniqueIndex('question_meta_slug_idx').on(t.slug)])

export const questionAttempts = pgTable('question_attempts', {
  id: id(),
  userId: userRef(),
  questionId: uuid('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  answer: text('answer').notNull(),
  language: text('language'),
  score: integer('score'),
  feedback: jsonb('feedback'),
  model: text('model'),
  createdAt: createdAt(),
}, (t) => [index('question_attempts_user_idx').on(t.userId, t.questionId)])

export const articles = pgTable('articles', {
  id: id(),
  slug: text('slug').notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  summary: text('summary').notNull(),
  body: text('body').notNull(), // light markdown: "## " headings, "- " bullets, blank-line paragraphs
  minutes: integer('minutes').notNull(),
  reviewedOn: text('reviewed_on').notNull(), // ISO date of the last content review
  reviewer: text('reviewer').notNull(),
  relatedQuestionSlugs: jsonb('related_question_slugs').notNull(),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex('articles_slug_idx').on(t.slug),
  index('articles_fts_idx').using('gin', sql`to_tsvector('english', ${t.title} || ' ' || ${t.summary} || ' ' || ${t.body})`),
])

export const libraryRefs = pgTable('library_refs', {
  id: id(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  kind: text('kind').notNull(),
  source: text('source').notNull(),
  url: text('url').notNull(),
  note: text('note').notNull(),
  free: boolean('free').notNull(),
}, (t) => [uniqueIndex('library_refs_url_idx').on(t.url)])

export const articleFeedback = pgTable('article_feedback', {
  id: id(),
  userId: userRef(),
  articleId: uuid('article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
  helpful: boolean('helpful').notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('article_feedback_user_article_idx').on(t.userId, t.articleId)])

export const notifications = pgTable('notifications', {
  id: id(),
  userId: userRef(),
  type: text('type').notNull(), // report_ready | learning_tasks | resume_parsed
  title: text('title').notNull(),
  body: text('body').notNull(),
  link: text('link'),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index('notifications_user_idx').on(t.userId, t.createdAt)])

export const bookmarks = pgTable('bookmarks', {
  id: id(),
  userId: userRef(),
  kind: text('kind').notNull(), // question | article | turn
  targetId: uuid('target_id').notNull(),
  note: text('note'),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('bookmarks_user_target_idx').on(t.userId, t.kind, t.targetId)])
