import { inArray } from 'drizzle-orm'
import type { Db } from '../db/client.js'
import { questions } from '../db/schema.js'
import { articles, libraryRefs, questionMeta } from '../db/schema-content.js'
import { codeProblems, practiceQuestions } from './content-questions.js'
import { articleSeeds, librarySeedRefs } from './content-articles.js'

/** Maps a practice-bank subject to the interview type and core subject used by interview retrieval. */
const coreOf: Record<string, { type: string; subject: string }> = {
  DSA: { type: 'DSA', subject: 'Data Structures' },
  OOP: { type: 'Subject', subject: 'OOP' },
  DBMS: { type: 'Subject', subject: 'DBMS' },
  OS: { type: 'Subject', subject: 'Operating Systems' },
  CN: { type: 'Subject', subject: 'Computer Networks' },
  Backend: { type: 'Technical', subject: 'Backend' },
  'System design': { type: 'System design', subject: 'System Design' },
  HR: { type: 'HR', subject: 'HR' },
  Behavioural: { type: 'Behavioural', subject: 'Behavioural' },
}

/** Idempotent: practice questions (core bank rows + practice metadata), library notes and references. */
export async function seedContent(db: Db) {
  const rows = practiceQuestions.map((p) => ({
    text: p.title, type: coreOf[p.subject].type, subject: coreOf[p.subject].subject, competency: p.tags[0], topic: p.tags.join(', '),
    difficulty: p.difficulty, status: 'approved', source: 'curated',
  }))
  await db.insert(questions).values(rows).onConflictDoNothing({ target: questions.text })
  const ids = await db.select({ id: questions.id, text: questions.text }).from(questions).where(inArray(questions.text, rows.map((r) => r.text)))
  const idByText = new Map(ids.map((r) => [r.text, r.id]))
  await db.insert(questionMeta).values(practiceQuestions.map((p) => ({
    questionId: idByText.get(p.title)!, slug: p.slug, title: p.title, bankSubject: p.subject, practiceType: p.type,
    companies: p.companies, tags: p.tags, outline: p.outline, problem: codeProblems[p.slug] ?? null,
  }))).onConflictDoNothing()

  await db.insert(articles).values(articleSeeds.map((a) => ({
    slug: a.slug, title: a.title, subject: a.subject, summary: a.summary, body: a.body, minutes: a.minutes,
    reviewedOn: a.reviewedOn, reviewer: a.reviewer, relatedQuestionSlugs: a.related,
  }))).onConflictDoNothing({ target: articles.slug })
  await db.insert(libraryRefs).values(librarySeedRefs).onConflictDoNothing({ target: libraryRefs.url })
}
