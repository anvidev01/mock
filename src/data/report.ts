/**
 * Evaluation report for session s-1107 (Backend SDE-1 · Technical, 6 Dec).
 * Other sessions are in `reportsById` below; the page looks reports up by :id.
 */
import { dimensions as rubricDims, overallScore, weights, type DimensionKey } from './rubric'

export interface Dimension {
  key: string
  name: string
  score: number
  /** one-line justification, written the way the evaluator would */
  note: string
  /** which questions the score is mostly based on */
  basis: string
}

export interface Quote {
  text: string
  /** mm:ss from the start of the session */
  at: string
  q: number
  point: string
}

export interface QuestionResult {
  n: number
  topic: string
  question: string
  why: string
  /** 'planned' came from the resume/JD plan; 'follow-up' was generated from an earlier answer */
  origin: 'planned' | 'follow-up'
  at: string
  duration: string
  answer: string
  score: number
  strong: string[]
  feedback: string
  learnLink?: { label: string; to: string }
}

export const report = {
  id: 's-1107',
  title: 'Backend SDE-1 · Technical',
  date: '6 Dec 2026',
  dateShort: '6 Dec',
  startedAt: '20:15 IST',
  duration: '32 min',
  questionsAsked: 9,
  score: 0 as number,
  previousScore: 47,
  previousLabel: 'Technical · first baseline, 22 Oct',
  benchmark: 72,
  role: 'Backend Engineer (SDE-1)',
  mode: 'Voice · adaptive · medium difficulty',
  basedOn: 'Resume v4 · Backend, Dec',
  verdict: 'Below the bar for a product-company backend round',
  verdictTone: 'warn' as const,
  summary:
    'You explain your own projects well and your HTTP answers were the strongest part of the session: correct status codes and why. ' +
    'The score is held back by database fundamentals under follow-up: you described a composite index as if column order does not matter, ' +
    'and your fix for two students ordering the last item was a read-then-write that would still oversell under load. ' +
    'When the interviewer pushed, answers got longer and less precise. Close the indexing and transaction gaps and this would read as a 70+.',
  evaluator: 'Rubric: Backend SDE-1 v3 · 11 dimensions · weighted',
}

const dimNotes: Record<DimensionKey, { score: number; note: string; basis: string }> = {
  correctness: { score: 62, note: 'HTTP and REST answers were right; the stock decrement and composite-index answers contained errors.', basis: 'Q3, Q4, Q6' },
  concepts: { score: 58, note: 'Knows what an index is, but not how a B-tree orders a multi-column key.', basis: 'Q2, Q4, Q5' },
  problem: { score: 66, note: 'Reached a workable answer on Q7 once prompted, but needed the hint about retries.', basis: 'Q6, Q7' },
  reasoning: { score: 68, note: 'Steps were in order; one jump from "same function" to "thread-safe" went unexamined.', basis: 'Q6, Q8' },
  depth: { score: 52, note: 'Answers stopped one level down. No mention of index-only scans, isolation levels or lock ordering.', basis: 'Q4, Q5, Q6, Q8' },
  relevance: { score: 77, note: 'Stayed on the question in 8 of 9 answers. Q5 drifted into Redis caching.', basis: 'All' },
  specificity: { score: 60, note: 'Good numbers on QuickBite and the internship; vague on database behaviour ("Postgres will figure it out").', basis: 'Q1, Q4, Q9' },
  clarity: { score: 70, note: 'Clear when confident. 41 filler words, mostly in Q4 to Q6.', basis: 'All' },
  structure: { score: 64, note: 'Q1 and Q9 had a beginning, middle and end. Technical answers started with the conclusion about half the time.', basis: 'Q1, Q2, Q9' },
  ownership: { score: 68, note: 'Clearly built the order state machine herself; less clear who designed the slot scheduler.', basis: 'Q1, Q7' },
  behavioural: { score: 76, note: 'Internship incident answer followed STAR with a measured result (40 to 3 failed checks a day).', basis: 'Q9' },
}

/** Dimensions assessed in a Technical session (weight > 0), named from the shared rubric. */
export const dimensions: Dimension[] = rubricDims
  .filter(d => weights.Technical[d.key] > 0)
  .map(d => ({ key: d.key, name: d.name, ...dimNotes[d.key] }))

/** Rubric dimensions with weight 0 for this interview type. */
export const notAssessed: string[] = rubricDims.filter(d => weights.Technical[d.key] === 0).map(d => d.name)

/** Overall session score, computed from the rubric weights. */
report.score = overallScore('Technical', Object.fromEntries(dimensions.map(d => [d.key, d.score])))

export const strengths: Quote[] = [
  {
    point: 'Explained the order lifecycle as an explicit state machine, including which transitions are illegal.',
    text: 'it goes PLACED, then ACCEPTED, then PREPARING, READY and PICKED_UP, and cancel is only allowed before PREPARING because after that the kitchen has already started',
    at: '02:14', q: 1,
  },
  {
    point: 'Picked the right status codes and could say why 409 and not 400.',
    text: "I'd return 201 with the Location header, and if the slot is full then 409 Conflict, not 400, because the request itself is valid, it's the state of the slot that's the problem",
    at: '07:40', q: 3,
  },
  {
    point: 'Behavioural answer had a measured outcome and named her own part in it.',
    text: 'the KYC callback was timing out after 30 seconds, I added a retry with exponential backoff and a dead-letter table, and we went from around 40 failed checks a day to 3',
    at: '29:05', q: 9,
  },
]

export const weaknesses: Quote[] = [
  {
    point: 'Composite index: assumed column order does not matter.',
    text: 'I think it will still use the index because created_at is in it, Postgres will basically figure out which column to use',
    at: '11:32', q: 4,
  },
  {
    point: 'Concurrency: read-then-write without a lock or a conditional update.',
    text: 'I would first check if stock is greater than zero and then decrement it, and both are in the same function so it should be fine',
    at: '17:48', q: 6,
  },
  {
    point: 'Idempotency: relied on the payment gateway to never retry.',
    text: "Razorpay won't send it twice, I think, they would handle that on their side",
    at: '21:10', q: 7,
  },
]

export const missingConcepts: { term: string; where: string; detail: string; topic: string }[] = [
  { term: 'Leftmost-prefix rule', where: 'Q4', detail: 'A B-tree on (canteen_id, created_at) is sorted by canteen_id first; a filter on created_at alone cannot seek into it.', topic: 'dbms-indexing' },
  { term: 'Covering index (INCLUDE)', where: 'Q5', detail: 'Adding status as an INCLUDE column lets the dashboard query run as an Index Only Scan.', topic: 'dbms-indexing' },
  { term: 'Isolation level for the stock decrement', where: 'Q6', detail: 'Under READ COMMITTED, two transactions can both read stock = 1. Use UPDATE ... WHERE stock > 0 or SELECT ... FOR UPDATE.', topic: 'transactions-isolation' },
  { term: 'Idempotency key', where: 'Q7', detail: 'Store the gateway payment_id with a unique constraint so a repeated callback becomes a no-op.', topic: 'idempotency' },
  { term: 'Lock ordering', where: 'Q8', detail: 'Acquire row locks in a fixed order (e.g. by id) to break the circular-wait condition.', topic: 'os-deadlock' },
]

export const questions: QuestionResult[] = [
  {
    n: 1, topic: 'Project · QuickBite', origin: 'planned', at: '00:52', duration: '3m 40s', score: 74,
    question: 'Walk me through what happens in QuickBite from the moment a student taps "Place order" to when the kitchen sees it.',
    why: 'Opening question from your resume: QuickBite is your most backend-heavy project and the claim "designed the order state machine" needed a first look.',
    answer:
      "So the React app calls POST /orders with the items and the pickup slot. Express validates it, we check the slot has capacity, and then insert into the orders table with status PLACED. Then the kitchen dashboard is polling every five seconds, so it picks it up. It goes PLACED, then ACCEPTED, then PREPARING, READY and PICKED_UP, and cancel is only allowed before PREPARING because after that the kitchen has already started. We also had, like, a Redis cache for the menu so that the menu page doesn't hit Postgres every time.",
    strong: ['Request path from client to database in order', 'Named states and illegal transitions', 'Why polling was acceptable at canteen scale (or what would replace it)'],
    feedback: 'Solid and specific. You lost points only for not saying why polling every 5 s was fine for one canteen, and what you would switch to (SSE or a websocket) at more load.',
  },
  {
    n: 2, topic: 'DBMS · Indexing', origin: 'planned', at: '04:40', duration: '2m 55s', score: 66,
    question: 'Your orders table has around 40,000 rows. What is the difference between a B-tree and a hash index in PostgreSQL, and which would you use for looking up orders by status?',
    why: 'Planned DBMS check. The JD you saved lists "PostgreSQL query tuning" as required.',
    answer:
      "B-tree is the default one, it keeps the keys sorted so it works for range queries, less than, greater than. Hash is only for equality. For status I would... actually status has only five values, so I'm not sure an index helps much there. Maybe a B-tree anyway because it's the default.",
    strong: ['B-tree supports ranges and ordering; hash supports equality only', 'Low-cardinality column: an index on status alone is rarely chosen', 'Partial index (WHERE status = \'PLACED\') for the hot subset'],
    feedback: 'Correct on B-tree vs hash, and good instinct on cardinality. You stopped there. A partial index on the small set of active orders was the answer the interviewer was waiting for.',
    learnLink: { label: 'DBMS indexing', to: '/app/learn/dbms-indexing' },
  },
  {
    n: 3, topic: 'Backend · REST', origin: 'planned', at: '07:35', duration: '2m 10s', score: 80,
    question: 'Which HTTP method and status code would you return when an order is created, and what if the pickup slot is already full?',
    why: 'Planned check on API design, matched to the "REST APIs" requirement in your saved JD.',
    answer:
      "POST, and I'd return 201 with the Location header, and if the slot is full then 409 Conflict, not 400, because the request itself is valid, it's the state of the slot that's the problem. In the body I'd send the next available slot so the app can suggest it.",
    strong: ['POST → 201 Created with Location', '409 for a state conflict, with a reason', 'A body the client can act on'],
    feedback: 'Strong answer. Suggesting the next free slot in the error body is a product-minded detail interviewers remember.',
  },
  {
    n: 4, topic: 'DBMS · Indexing', origin: 'follow-up', at: '10:05', duration: '3m 30s', score: 41,
    question: 'Suppose you have a composite index on (canteen_id, created_at). A report query filters only on created_at > now() - interval \'1 day\'. Will it use that index? Why?',
    why: 'Follow-up: in Q2 you said "index all the columns in the WHERE clause", so the interviewer checked whether you know how multi-column indexes are ordered.',
    answer:
      "Hmm. I think it will still use the index because created_at is in it, Postgres will basically figure out which column to use. Like, the index has both columns so it can look up either one. Maybe it is a bit slower than if created_at was first, but it should use it. Actually I'm not fully sure, I would check with EXPLAIN.",
    strong: ['A B-tree on (a, b) is sorted by a, then b; it can seek on a or on (a, b), not on b alone', 'Planner will usually choose a Seq Scan, or a full index scan if it is much smaller', 'Fix: separate index on created_at, or put created_at first if that is the common filter', 'Mention checking with EXPLAIN (ANALYZE, BUFFERS)'],
    feedback: 'This is the main gap in the session. The index is ordered by canteen_id first, so there is no way to jump to "last day" without reading all of it. Saying you would check with EXPLAIN was the right instinct; lead with it next time and reason from the sort order.',
    learnLink: { label: 'Composite index column order', to: '/app/learn/dbms-indexing' },
  },
  {
    n: 5, topic: 'DBMS · Indexing', origin: 'follow-up', at: '13:40', duration: '3m 05s', score: 48,
    question: 'The kitchen dashboard runs SELECT id, status FROM orders WHERE canteen_id = $1 AND created_at > $2. How would you make it avoid reading the table at all?',
    why: 'Follow-up to Q4 to measure depth: whether you know about index-only scans.',
    answer:
      "Avoid reading the table... so we could cache it in Redis, like we did for the menu, and invalidate it when a new order comes in. Or, um, maybe a materialized view? I haven't really used that. Basically I'd cache it.",
    strong: ['Covering index: (canteen_id, created_at) INCLUDE (status)', 'Index Only Scan, and why the visibility map / VACUUM matters', 'Caching is a separate trade-off, not the database answer'],
    feedback: 'You moved to caching, which answers a different question. The interviewer wanted a covering index so Postgres can answer from the index alone. Your 7.8 s pause before answering was the longest in the session.',
    learnLink: { label: 'Covering indexes', to: '/app/learn/dbms-indexing' },
  },
  {
    n: 6, topic: 'DBMS · Transactions', origin: 'follow-up', at: '16:50', duration: '3m 45s', score: 52,
    question: 'Two students try to order the last samosa at the same moment. How do you make sure stock never goes below zero?',
    why: 'Follow-up: your Q1 answer covered the happy path but did not mention concurrency, and your resume says you designed the order flow.',
    answer:
      "I would first check if stock is greater than zero and then decrement it, and both are in the same function so it should be fine. And it's inside a transaction, so... yeah. If two requests come, one of them will see zero. I think Postgres handles that with the transaction.",
    strong: ['Read-then-write races even inside a transaction under READ COMMITTED', 'Atomic conditional update: UPDATE items SET stock = stock - 1 WHERE id = $1 AND stock > 0, check rows affected', 'Or SELECT ... FOR UPDATE, or SERIALIZABLE with retry', 'Mention the CHECK (stock >= 0) constraint as a backstop'],
    feedback: 'Being inside a transaction does not stop two transactions from reading stock = 1 at the same time. A single conditional UPDATE is the simplest correct fix; you would have scored 75+ with it.',
    learnLink: { label: 'Isolation levels', to: '/app/learn/transactions-isolation' },
  },
  {
    n: 7, topic: 'Backend · Payments', origin: 'follow-up', at: '20:35', duration: '3m 20s', score: 58,
    question: 'If the payment success webhook from Razorpay arrives twice for the same order, what happens in your system?',
    why: 'Follow-up: your Q6 answer assumed each request arrives exactly once.',
    answer:
      "Razorpay won't send it twice, I think, they would handle that on their side. But if it does, hmm, then the order would be marked paid twice, which is fine actually because it's the same status. Oh, but if we also send the SMS then the student gets two SMS. So we should check if it's already PAID before doing anything.",
    strong: ['Webhooks are at-least-once; duplicates are normal', 'Idempotency key: unique constraint on gateway payment_id', 'Make side effects (SMS, ledger entry) conditional on the state transition actually happening'],
    feedback: 'You got there, which counts. Start from "webhooks are at-least-once" and the answer becomes: unique payment_id plus a state-transition guard. Checking status first without a lock has the same race as Q6.',
    learnLink: { label: 'Idempotency keys', to: '/app/learn/idempotency' },
  },
  {
    n: 8, topic: 'OS · Concurrency', origin: 'planned', at: '24:10', duration: '2m 50s', score: 62,
    question: 'What are the four conditions for a deadlock? How would you prevent one between two transactions that lock rows in a different order?',
    why: 'Planned OS check. Your last two sessions showed OS concurrency as the lowest-scoring area.',
    answer:
      "Mutual exclusion, hold and wait, no preemption and circular wait. Hold and wait is when... two processes are waiting for each other in a circle. For transactions, I think the database detects it and kills one of them, so we just retry.",
    strong: ['All four Coffman conditions, correctly defined', 'Hold-and-wait: holding one resource while requesting another', 'Prevention by lock ordering (always lock lower id first)', 'Postgres detects deadlocks after deadlock_timeout and aborts one; retry is the fallback, not the design'],
    feedback: 'You named all four conditions, but then described circular wait when asked about hold-and-wait. Retrying is fine as a fallback; the expected prevention is acquiring locks in a consistent order.',
    learnLink: { label: 'Deadlock conditions', to: '/app/learn/os-deadlock' },
  },
  {
    n: 9, topic: 'Behavioural', origin: 'planned', at: '27:30', duration: '3m 55s', score: 82,
    question: 'Tell me about a time something broke in production during your internship. What did you do?',
    why: 'Planned behavioural question tied to the internship on your resume.',
    answer:
      "In my second month, the KYC status service started failing checks in the evening. The KYC callback was timing out after 30 seconds, I added a retry with exponential backoff and a dead-letter table, and we went from around 40 failed checks a day to 3. My mentor reviewed it, and I also wrote the integration test for the timeout case, which was one of the tests that took coverage from 52 to 78 percent.",
    strong: ['Situation and stakes in one sentence', 'Her own actions, not the team\'s', 'Measured result', 'What she would do differently'],
    feedback: 'Good STAR structure with real numbers. Add one sentence on what you would change (an alert on the dead-letter table, for example) to show reflection.',
  },
]

export const speech = {
  wpm: 148,
  wpmRange: [125, 160] as [number, number],
  fillers: 41,
  fillersPerMin: 1.8,
  fillerBreakdown: [
    { word: 'basically', count: 14 },
    { word: 'like', count: 11 },
    { word: '"so" to start a sentence', count: 9 },
    { word: 'actually', count: 7 },
  ],
  fillerPeak: 'Q4 to Q6 (23 of 41)',
  longestPause: '7.8 s',
  longestPauseAt: '13:52 · before answering Q5',
  talkRatio: 71,
  answerLengthAvg: '3m 15s',
}

export const nextSteps: { title: string; detail: string; to: string; time: string; due: string }[] = [
  { title: 'Reassess DBMS indexing', detail: 'You have finished the three indexing tasks. 3 new questions on column order and covering indexes.', to: '/app/learn/dbms-indexing', time: '~8 min', due: 'Tue 8 Dec' },
  { title: 'Isolation levels and the lost update', detail: 'Watch the CMU lecture segment on concurrency control, then 5 practice questions on anomalies.', to: '/app/learn/transactions-isolation', time: '~70 min', due: 'Thu 10 Dec' },
  { title: 'Idempotent webhook handler', detail: 'Code exercise: make a duplicate Razorpay callback a no-op using a unique constraint.', to: '/app/learn/idempotency', time: '~35 min', due: 'Next week' },
  { title: 'Deadlock conditions and lock ordering', detail: 'OSTEP chapter 32, then reproduce a two-transaction deadlock in psql.', to: '/app/learn/os-deadlock', time: '~50 min', due: 'Fri 11 Dec' },
]

/* ---------------------------------------------------------------- other sessions */

/** Shorter reports for older sessions: score, summary and the dimensions that moved most. */
export interface BasicReport {
  id: string
  title: string
  date: string
  startedAt: string
  duration: string
  questionsAsked: number
  score: number
  summary: string
  dims: { name: string; score: number }[]
}

export const reportsById: Record<string, BasicReport> = {
  's-1102': {
    id: 's-1102', title: 'Resume Defense · QuickBite', date: '3 Dec 2026', startedAt: '17:30 IST', duration: '24 min', questionsAsked: 7, score: 58,
    summary: 'You could explain the order state machine and why each transition exists. The Redis cache and the rate-limit claims were not backed up: you could not say what was cached, for how long, or what happened on a miss.',
    dims: [{ name: 'Project ownership', score: 66 }, { name: 'Specificity', score: 52 }, { name: 'Depth of knowledge', score: 50 }, { name: 'Technical correctness', score: 61 }],
  },
  's-1094': {
    id: 's-1094', title: 'DBMS fundamentals', date: '29 Nov 2026', startedAt: '21:02 IST', duration: '20 min', questionsAsked: 6, score: 52,
    summary: 'Normalisation and joins were solid. Composite indexes and isolation levels were where the score dropped: the answers named the terms but could not say when an index is skipped or what a phantom read is.',
    dims: [{ name: 'Technical correctness', score: 55 }, { name: 'Conceptual understanding', score: 50 }, { name: 'Depth of knowledge', score: 44 }, { name: 'Communication clarity', score: 66 }],
  },
  's-1088': {
    id: 's-1088', title: 'HR round · campus drive', date: '25 Nov 2026', startedAt: '10:20 IST', duration: '18 min', questionsAsked: 8, score: 71,
    summary: 'Clear, short answers on relocation and shifts. "Tell me about yourself" ran to three minutes; aim for ninety seconds and lead with the project you most want to be asked about.',
    dims: [{ name: 'Relevance', score: 78 }, { name: 'Communication clarity', score: 74 }, { name: 'Answer structure', score: 63 }, { name: 'Behavioural responses', score: 70 }],
  },
}
