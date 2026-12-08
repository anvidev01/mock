/**
 * Knowledge Gap Engine, learning roadmap, topic content and progress analytics
 * for the demo candidate. Numbers agree with src/data/user.ts.
 */

import { sessions } from './interviews'
import { readiness } from './user'

export type Severity = 'high' | 'medium' | 'low'
export type GapStatus = 'ready' | 'learning' | 'not-started' | 'verified'
export type TaskType = 'read' | 'watch' | 'practise' | 'code' | 'reassess'
export type Week = 'past' | 'this' | 'next' | 'later'

export interface Gap {
  id: string
  subject: string
  competency: string
  subtopic: string
  topic: string // slug used by /app/learn/:topic
  evidence: string[]
  observed: string
  severity: Severity
  status: GapStatus
  score: number | null
  tasksDone: number
  tasksTotal: number
}

const gapRows: Gap[] = [
  {
    id: 'g1', subject: 'DBMS', competency: 'Indexing', subtopic: 'Composite index column order',
    topic: 'dbms-indexing', evidence: ['s-1107, Q4', 's-1094, Q2'], severity: 'high', status: 'ready', score: 41,
    observed: 'Said a (canteen_id, created_at) index serves a filter on created_at alone.', tasksDone: 3, tasksTotal: 4,
  },
  {
    id: 'g2', subject: 'DBMS', competency: 'Indexing', subtopic: 'Covering indexes and index-only scans',
    topic: 'dbms-indexing', evidence: ['s-1107, Q5'], severity: 'medium', status: 'ready', score: 48,
    observed: 'Answered "avoid reading the table" with a Redis cache.', tasksDone: 3, tasksTotal: 4,
  },
  {
    id: 'g3', subject: 'DBMS', competency: 'Transactions', subtopic: 'Isolation levels and the lost update',
    topic: 'transactions-isolation', evidence: ['s-1107, Q6', 's-1094, Q5'], severity: 'high', status: 'learning', score: 52,
    observed: 'Read-then-write stock decrement; assumed a transaction alone prevents the race.', tasksDone: 0, tasksTotal: 3,
  },
  {
    id: 'g4', subject: 'Operating Systems', competency: 'Concurrency', subtopic: 'Deadlock conditions and prevention',
    topic: 'os-deadlock', evidence: ['s-1107, Q8', 's-1076, Q3'], severity: 'high', status: 'learning', score: 62,
    observed: 'Named the four Coffman conditions, defined hold-and-wait as circular wait.', tasksDone: 0, tasksTotal: 4,
  },
  {
    id: 'g5', subject: 'Backend & APIs', competency: 'Reliability', subtopic: 'Idempotency keys for webhooks',
    topic: 'idempotency', evidence: ['s-1107, Q7'], severity: 'medium', status: 'not-started', score: 58,
    observed: 'Assumed the payment gateway never retries a callback.', tasksDone: 0, tasksTotal: 2,
  },
  {
    id: 'g6', subject: 'System Design', competency: 'Caching', subtopic: 'Cache invalidation (cache-aside vs write-through)',
    topic: 'cache-invalidation', evidence: ['s-1102, Q6'], severity: 'medium', status: 'not-started', score: 37,
    observed: 'Could not say when the QuickBite menu cache is invalidated after a price change.', tasksDone: 0, tasksTotal: 3,
  },
  {
    id: 'g7', subject: 'DSA', competency: 'Graphs', subtopic: 'Topological sort (Kahn\'s algorithm)',
    topic: 'dsa-toposort', evidence: ['s-1081, Q2'], severity: 'low', status: 'not-started', score: 55,
    observed: 'Correct DFS approach, missed cycle detection.', tasksDone: 0, tasksTotal: 2,
  },
  {
    id: 'g8', subject: 'Computer Networks', competency: 'HTTP', subtopic: 'TLS handshake order',
    topic: 'cn-tls', evidence: ['s-1061, Q4', 's-1107, Q3'], severity: 'low', status: 'verified', score: 71,
    observed: 'Was 48 on 2 Nov; reassessed at 71 on 30 Nov.', tasksDone: 3, tasksTotal: 3,
  },
]

/** Severity follows the score: under 45 is high, under 60 medium, otherwise low. */
export const severityFor = (score: number | null): Severity => score === null ? 'medium' : score < 45 ? 'high' : score < 60 ? 'medium' : 'low'
export const gaps: Gap[] = gapRows.map(g => ({ ...g, severity: severityFor(g.score) }))

export interface Task {
  id: string
  type: TaskType
  title: string
  source?: string
  topic: string
  gapLabel: string
  minutes: number
  due: string
  week: Week
  done: boolean
  /** 0–100, for long tasks that can be partly done */
  progress?: number
}

export const tasks: Task[] = [
  { id: 't1', type: 'read', title: 'Multicolumn indexes and index-only scans', source: 'PostgreSQL 17 docs, §11.3 and §11.9', topic: 'dbms-indexing', gapLabel: 'DBMS · Indexing', minutes: 25, due: 'Wed 2 Dec', week: 'past', done: true },
  { id: 't2', type: 'practise', title: '6 questions on composite indexes', topic: 'dbms-indexing', gapLabel: 'DBMS · Indexing', minutes: 30, due: 'Fri 4 Dec', week: 'past', done: true },
  { id: 't3', type: 'code', title: 'Make the kitchen dashboard query an Index Only Scan', topic: 'dbms-indexing', gapLabel: 'DBMS · Indexing', minutes: 40, due: 'Sun 6 Dec', week: 'past', done: true },
  { id: 't4', type: 'reassess', title: 'Reassess DBMS indexing: 3 new questions', topic: 'dbms-indexing', gapLabel: 'DBMS · Indexing', minutes: 8, due: 'Tue 8 Dec', week: 'this', done: false },
  { id: 't5', type: 'watch', title: 'Concurrency control: two-phase locking and isolation', source: 'CMU 15-445, Fall 2024 · 38 min segment', topic: 'transactions-isolation', gapLabel: 'DBMS · Transactions', minutes: 40, due: 'Wed 9 Dec', week: 'this', done: false, progress: 35 },
  { id: 't6', type: 'practise', title: '5 questions on dirty reads, lost updates and write skew', topic: 'transactions-isolation', gapLabel: 'DBMS · Transactions', minutes: 30, due: 'Thu 10 Dec', week: 'this', done: false },
  { id: 't7', type: 'read', title: 'Common concurrency problems', source: 'OSTEP, chapter 32', topic: 'os-deadlock', gapLabel: 'OS · Concurrency', minutes: 35, due: 'Fri 11 Dec', week: 'this', done: false },

  { id: 't8', type: 'code', title: 'Reproduce and fix a two-transaction deadlock in psql', topic: 'os-deadlock', gapLabel: 'OS · Concurrency', minutes: 30, due: 'Mon 14 Dec', week: 'next', done: false },
  { id: 't9', type: 'practise', title: '4 questions on Coffman conditions and lock ordering', topic: 'os-deadlock', gapLabel: 'OS · Concurrency', minutes: 20, due: 'Tue 15 Dec', week: 'next', done: false },
  { id: 't10', type: 'code', title: 'Idempotent Razorpay webhook handler (Express + Postgres)', topic: 'idempotency', gapLabel: 'Backend · Reliability', minutes: 35, due: 'Wed 16 Dec', week: 'next', done: false },
  { id: 't11', type: 'reassess', title: 'Reassess transactions and isolation levels', topic: 'transactions-isolation', gapLabel: 'DBMS · Transactions', minutes: 10, due: 'Fri 18 Dec', week: 'next', done: false },

  { id: 't12', type: 'read', title: 'Caching strategies: cache-aside, write-through, TTLs', source: 'AWS whitepaper "Caching best practices" + Mocklingo notes', topic: 'cache-invalidation', gapLabel: 'System Design · Caching', minutes: 30, due: 'Week of 21 Dec', week: 'later', done: false },
  { id: 't13', type: 'code', title: 'LRU cache with TTL in Java (LinkedHashMap)', topic: 'cache-invalidation', gapLabel: 'System Design · Caching', minutes: 45, due: 'Week of 21 Dec', week: 'later', done: false },
  { id: 't14', type: 'watch', title: 'Topological sort and cycle detection', source: 'William Fiset, Graph Theory playlist · 14 min', topic: 'dsa-toposort', gapLabel: 'DSA · Graphs', minutes: 15, due: 'Week of 21 Dec', week: 'later', done: false },
  { id: 't15', type: 'reassess', title: 'Reassess OS concurrency', topic: 'os-deadlock', gapLabel: 'OS · Concurrency', minutes: 10, due: 'Week of 28 Dec', week: 'later', done: false },
]

export const reassessment = {
  topic: 'dbms-indexing',
  title: 'DBMS indexing',
  questions: 3,
  minutes: 8,
  lastScore: 45, // mean of Q4 (41) and Q5 (48) in s-1107
  covers: ['Composite index column order', 'Covering indexes and index-only scans'],
}

/* ------------------------------------------------------------ topic detail */

export const topicDetail = {
  slug: 'dbms-indexing',
  subject: 'DBMS',
  competency: 'Indexing',
  title: 'Composite and covering indexes',
  subtopics: ['Composite index column order', 'Covering indexes and index-only scans'],
  severity: 'high' as Severity,
  status: 'ready' as GapStatus,
  observed: [
    { session: 's-1107', sessionTitle: 'Backend SDE-1 · Technical', date: '6 Dec', q: 4, at: '11:32', score: 41, text: 'I think it will still use the index because created_at is in it, Postgres will basically figure out which column to use.' },
    { session: 's-1107', sessionTitle: 'Backend SDE-1 · Technical', date: '6 Dec', q: 5, at: '14:01', score: 48, text: "Avoid reading the table... so we could cache it in Redis, like we did for the menu, and invalidate it when a new order comes in." },
    { session: 's-1094', sessionTitle: 'DBMS fundamentals', date: '29 Nov', q: 2, at: '03:18', score: 38, text: 'You just create an index on every column that is in the WHERE clause, then all the queries become fast.' },
  ],
  outline: [
    { h: 'A B-tree index is one sorted list', body: 'An index on (canteen_id, created_at) is sorted by canteen_id, and by created_at only within each canteen_id. Think of a phone book sorted by surname, then first name.' },
    { h: 'Leftmost prefix', body: 'The index can seek on canteen_id, or on canteen_id plus a range of created_at. A filter on created_at alone has no sorted region to jump to, so the planner usually picks a Seq Scan. PostgreSQL 18 can sometimes skip-scan when the leading column has very few values; do not build an interview answer on that.' },
    { h: 'Column order rule of thumb', body: 'Equality columns first, then the range column. WHERE canteen_id = 3 AND created_at > ... wants (canteen_id, created_at), not the reverse.' },
    { h: 'Covering indexes', body: 'CREATE INDEX ... ON orders (canteen_id, created_at) INCLUDE (status) stores status in the leaf pages so the query can be answered from the index (Index Only Scan). It only skips the heap for pages the visibility map marks all-visible, so a recently vacuumed table matters.' },
    { h: 'Every index has a write cost', body: 'Each INSERT and UPDATE of an indexed column writes to every index. "Index every column in the WHERE clause" slows writes and often leaves indexes the planner never uses.' },
    { h: 'Prove it with EXPLAIN', body: 'EXPLAIN (ANALYZE, BUFFERS) shows Seq Scan vs Index Scan vs Index Only Scan, actual rows, and "Heap Fetches". Lead your answer with the plan you expect, then say how you would check.' },
  ],
  resources: [
    { type: 'Docs', title: 'PostgreSQL documentation, Chapter 11: Indexes', detail: '§11.3 Multicolumn Indexes and §11.9 Index-Only Scans and Covering Indexes', length: '25 min read', why: 'The exact rules for which multicolumn index scans are efficient, from the source. Short and precise.', href: 'https://www.postgresql.org/docs/current/indexes.html', done: true },
    { type: 'Article', title: 'Use The Index, Luke: The Concatenated Index', detail: 'Markus Winand', length: '15 min read', why: 'Draws the sorted index so you can see why a filter on the second column cannot use it. Matches your Q4 mistake directly.', href: 'https://use-the-index-luke.com/sql/where-clause/the-equals-operator/concatenated-keys', done: true },
    { type: 'Lecture', title: 'CMU 15-445/645 Intro to Database Systems: Tree Indexes', detail: 'Andy Pavlo, Fall 2024. Watch from 0:00 to 0:42', length: '42 min of 1h 20m', why: 'How B+tree leaf pages are laid out and why composite keys sort the way they do. Optional if the two readings clicked.', href: 'https://15445.courses.cs.cmu.edu/', done: false },
  ],
  practice: [
    { id: 'q-dbms-212', title: 'Which of these queries can use an index on (a, b, c)?', difficulty: 'Easy', tags: ['Indexing'], status: 'Solved' },
    { id: 'q-dbms-219', title: 'Order the columns of a composite index for a dashboard query', difficulty: 'Medium', tags: ['Indexing', 'PostgreSQL'], status: 'Solved' },
    { id: 'q-dbms-224', title: 'Why does this query still do Heap Fetches with an index-only plan?', difficulty: 'Medium', tags: ['Indexing', 'VACUUM'], status: 'Attempted' },
    { id: 'q-dbms-231', title: 'Partial index for active orders: write it and explain when it is chosen', difficulty: 'Medium', tags: ['Indexing'], status: 'Not tried' },
    { id: 'q-dbms-240', title: 'Index on a low-cardinality column: when is it worth it?', difficulty: 'Hard', tags: ['Indexing', 'Planner'], status: 'Not tried' },
  ],
  exercise: {
    id: 'idx-orders',
    title: 'Make the kitchen dashboard query an Index Only Scan',
    brief: 'The sandbox has orders(id, canteen_id, status, created_at, total) with 200,000 seeded rows across 12 canteens. Write one index so the query below runs as an Index Only Scan, then paste EXPLAIN (ANALYZE, BUFFERS) before and after.',
    sql: `SELECT id, status
FROM orders
WHERE canteen_id = 3
  AND created_at > now() - interval '1 day';`,
    result: 'Submitted 6 Dec · Index Only Scan, Heap Fetches: 0 · 112 ms → 0.9 ms',
  },
  history: [
    { label: 'DBMS fundamentals', date: '29 Nov', session: 's-1094', score: 38, kind: 'Interview' },
    { label: 'Backend SDE-1 · Technical', date: '6 Dec', session: 's-1107', score: 45, kind: 'Interview' },
  ],
}

/* ------------------------------------------------------------ dashboard extras */

export const upcomingDrive = {
  title: 'Campus drive',
  company: 'Product company, backend SDE-1',
  date: 'Sat 12 Dec',
  daysLeft: 5,
  rounds: 'Online test, two technical rounds, HR',
  addedFrom: 'TPO notice, added 2 Dec',
}

export const resumeStatus = {
  ats: 78,
  version: 'v4 · Backend, Dec',
  jdTitle: 'SDE-1 Backend, product company (campus)',
  jdMatch: 71,
  jdId: 'jd-201',
}

/* ------------------------------------------------------------ progress analytics */

/** Weekly activity per readiness.weeks (Monday starts), derived from the session list in interviews.ts. */
const monthIdx: Record<string, number> = { Oct: 9, Nov: 10, Dec: 11 }
const toDate = (d: string) => { const [a, b] = d.split(' '); return /^\d/.test(a) ? new Date(2026, monthIdx[b], +a) : new Date(2026, monthIdx[a], +b) }
const weekStarts = readiness.weeks.map(toDate)
const counted = sessions.filter(s => s.status !== 'interrupted')
const bucket = (s: (typeof sessions)[number]) => {
  const t = toDate(s.date).getTime()
  return weekStarts.findIndex((w, i) => t >= w.getTime() && (i === weekStarts.length - 1 || t < weekStarts[i + 1].getTime()))
}
const perWeek = (f: (s: (typeof sessions)[number]) => number) =>
  weekStarts.map((_, i) => counted.filter(s => bucket(s) === i).reduce((a, s) => a + f(s), 0))
export const activity = {
  sessions: perWeek(() => 1),
  minutes: perWeek(s => s.minutes),
  questions: perWeek(s => (s.questions.match(/\d+/g) ?? []).reduce((a, n) => a + +n, 0)),
}

/** Dates the competency history arrays in user.ts were measured at. */
export const checkpoints = ['19 Oct', '2 Nov', '9 Nov', '16 Nov', '30 Nov', '7 Dec']

/** How each competency's latest change is backed. */
export const evidenceOfChange: Record<string, { kind: 'verified' | 'interview' | 'self'; note: string; tasksDone: number }> = {
  DSA: { kind: 'interview', note: 'Two DSA rounds, 9 Nov and 30 Nov', tasksDone: 4 },
  OOP: { kind: 'interview', note: 'Measured in technical interviews', tasksDone: 0 },
  DBMS: { kind: 'verified', note: 'Reassessed 29 Nov, then scored again in s-1107', tasksDone: 6 },
  'Operating Systems': { kind: 'interview', note: 'Dropped on Q8 in s-1107; no OS tasks done in 3 weeks', tasksDone: 0 },
  'Computer Networks': { kind: 'verified', note: 'TLS reassessment 30 Nov: 48 to 71', tasksDone: 3 },
  'Backend & APIs': { kind: 'interview', note: 'REST answers in s-1107', tasksDone: 2 },
  'System Design': { kind: 'self', note: '5 learning tasks done, not yet reassessed', tasksDone: 5 },
  'Project Ownership': { kind: 'interview', note: 'Resume Defense, 3 Dec', tasksDone: 0 },
  Communication: { kind: 'interview', note: 'Speech stats across sessions', tasksDone: 0 },
  Behavioural: { kind: 'interview', note: 'HR round, 25 Nov; Q9 in s-1107', tasksDone: 1 },
}

export const turnedStrong = [
  { name: 'Computer Networks', from: 50, to: 61, benchmark: 60, when: 'Crossed benchmark 30 Nov', how: 'TLS handshake reassessment, 48 to 71' },
  { name: 'Behavioural', from: 55, to: 69, benchmark: 65, when: 'Crossed benchmark 25 Nov', how: 'HR round with STAR answers' },
  { name: 'OOP', from: 63, to: 72, benchmark: 70, when: 'Crossed benchmark 30 Nov', how: 'Composition vs inheritance follow-ups' },
  { name: 'Backend & APIs', from: 58, to: 70, benchmark: 70, when: 'Reached benchmark 7 Dec', how: 'REST and status codes in s-1107' },
]

export const reassessments = [
  { topic: 'TLS handshake order', date: '30 Nov', before: 48, after: 71 },
  { topic: 'SQL joins and GROUP BY', date: '29 Nov', before: 44, after: 63 },
  { topic: 'Two-pointer patterns', date: '24 Nov', before: 51, after: 60 },
  { topic: 'Normalisation (2NF/3NF)', date: '16 Nov', before: 40, after: 46 },
]
