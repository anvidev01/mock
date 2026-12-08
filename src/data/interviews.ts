/**
 * Mock data for the interview area: history, setup options and the scripted
 * live-room demo. Values agree with src/data/user.ts (11 finished sessions,
 * s-1107 is the latest scored technical interview at 63, Free plan 2 of 3 used).
 */

export type InterviewType =
  | 'technical' | 'dsa' | 'oop' | 'dbms' | 'os' | 'cn' | 'backend' | 'sysdesign'
  | 'project' | 'hr' | 'behavioural' | 'fullloop'

export const interviewTypes: { id: InterviewType; label: string; covers: string; group: 'Technical' | 'Subject' | 'Project & people' }[] = [
  { id: 'technical', label: 'Technical, mixed', covers: 'A project warm start, then 2–3 core subjects and one API problem', group: 'Technical' },
  { id: 'fullloop', label: 'Full loop', covers: 'Technical, project and HR back to back, like a campus final round', group: 'Technical' },
  { id: 'dsa', label: 'DSA', covers: 'Talk through approach and complexity; code in the editor if you want', group: 'Technical' },
  { id: 'sysdesign', label: 'Fresher system design', covers: 'Small systems: URL shortener, canteen ordering, rate limiter', group: 'Technical' },
  { id: 'dbms', label: 'DBMS', covers: 'Normalisation, indexing, transactions, isolation levels, SQL', group: 'Subject' },
  { id: 'os', label: 'Operating Systems', covers: 'Processes vs threads, scheduling, deadlocks, paging', group: 'Subject' },
  { id: 'cn', label: 'Computer Networks', covers: 'TCP vs UDP, what happens when you type a URL, DNS, HTTP', group: 'Subject' },
  { id: 'oop', label: 'OOP', covers: 'SOLID, composition vs inheritance, a small class design', group: 'Subject' },
  { id: 'backend', label: 'Backend & APIs', covers: 'REST design, auth, idempotency, caching, pagination', group: 'Subject' },
  { id: 'project', label: 'Project deep-dive', covers: 'One project from your resume, followed down to the code', group: 'Project & people' },
  { id: 'hr', label: 'HR', covers: 'Relocation, notice, CGPA questions, why this company', group: 'Project & people' },
  { id: 'behavioural', label: 'Behavioural', covers: 'Conflict, failure, ownership; answers checked for STAR structure', group: 'Project & people' },
]

export const targetRoles = ['Backend Engineer (SDE-1)', 'Full-stack Engineer (SDE-1)', 'Software Engineer, generalist', 'Graduate Engineer Trainee']

/** Mock JDs the candidate has added. The jobs area may own the full versions. */
export const linkedJDs = [
  { id: 'jd-fintech', jobId: 'jd-1', label: 'SDE-1 Backend · fintech, Bengaluru', focus: 'idempotent payment APIs and Postgres', match: 71 },
  { id: 'jd-saas', jobId: 'jd-3', label: 'Associate Software Engineer · B2B SaaS, Pune', focus: 'REST APIs and caching', match: 64 },
  { id: 'jd-service', jobId: 'jd-2', label: 'Graduate Engineer Trainee · campus drive', focus: 'core CS fundamentals and aptitude', match: 82 },
]

export const resumeVersions = [
  { id: 'v4', label: 'v4 · Backend, Dec', note: 'active' },
  { id: 'v3', label: 'v3 · General, Nov', note: '' },
  { id: 'v2', label: 'v2 · Campus drive, Oct', note: '' },
]

export type Difficulty = 'warmup' | 'campus' | 'product' | 'stretch'
export const difficulties: { id: Difficulty; label: string; line: string }[] = [
  { id: 'warmup', label: 'Warm-up', line: 'Definitions and one follow-up. Good for the morning of an interview.' },
  { id: 'campus', label: 'Campus', line: 'The level of a typical service-company or TPO-run technical round.' },
  { id: 'product', label: 'Product-company', line: 'Follow-ups until your answer runs out. Expect "why" twice per question.' },
  { id: 'stretch', label: 'Stretch', line: 'Asks past SDE-1 expectations. Scores will drop; that is the point.' },
]

export type Mode = 'voice' | 'video' | 'text'
export type Pace = 'patient' | 'standard' | 'brisk'

/* ---------------------------------------------------------------- history */

export type SessionStatus = 'scored' | 'interrupted' | 'generating'
export interface Session {
  id: string
  title: string
  type: InterviewType | 'defense' | 'reassessment'
  typeLabel: string
  date: string
  month: 'Dec' | 'Nov' | 'Oct'
  time: string
  duration: string
  minutes: number
  score: number | null
  status: SessionStatus
  jd?: string
  questions: string
  note?: string
}

export const sessions: Session[] = [
  {
    id: 's-1110', title: 'Operating Systems reassessment', type: 'reassessment', typeLabel: 'Reassessment',
    date: '7 Dec', month: 'Dec', time: '18:40', duration: '12 min', minutes: 12, score: null, status: 'generating',
    questions: '5 questions', note: 'From your learning plan. Reassessments do not use interview credits.',
  },
  {
    id: 's-1109', title: 'Full loop · SDE-1 Backend, fintech', type: 'fullloop', typeLabel: 'Full loop',
    date: '7 Dec', month: 'Dec', time: '11:05', duration: '4 min 10 s', minutes: 4, score: null, status: 'interrupted',
    jd: 'SDE-1 Backend · fintech, Bengaluru', questions: 'Stopped at Q2 of ~11',
    note: 'Connection dropped. Under 5 minutes, so no credit was used.',
  },
  { id: 's-1107', title: 'Backend SDE-1 · Technical', type: 'technical', typeLabel: 'Technical, mixed', date: '6 Dec', month: 'Dec', time: '20:15', duration: '32 min', minutes: 32, score: 63, status: 'scored', jd: 'SDE-1 Backend · fintech, Bengaluru', questions: '9 questions' },
  { id: 's-1102', title: 'Resume Defense · QuickBite', type: 'defense', typeLabel: 'Resume Defense', date: '3 Dec', month: 'Dec', time: '17:30', duration: '24 min', minutes: 24, score: 58, status: 'scored', questions: '7 questions' },
  { id: 's-1094', title: 'DBMS fundamentals', type: 'dbms', typeLabel: 'DBMS', date: '29 Nov', month: 'Nov', time: '21:02', duration: '20 min', minutes: 20, score: 52, status: 'scored', questions: '6 questions' },
  { id: 's-1088', title: 'HR round · campus drive', type: 'hr', typeLabel: 'HR', date: '25 Nov', month: 'Nov', time: '10:20', duration: '18 min', minutes: 18, score: 71, status: 'scored', jd: 'Graduate Engineer Trainee · campus drive', questions: '8 questions' },
  { id: 's-1081', title: 'Arrays, hashing and two pointers', type: 'dsa', typeLabel: 'DSA', date: '21 Nov', month: 'Nov', time: '19:45', duration: '30 min', minutes: 30, score: 55, status: 'scored', questions: '3 problems' },
  { id: 's-1076', title: 'Processes, threads and scheduling', type: 'os', typeLabel: 'Operating Systems', date: '17 Nov', month: 'Nov', time: '22:10', duration: '20 min', minutes: 20, score: 43, status: 'scored', questions: '6 questions' },
  { id: 's-1069', title: 'Behavioural · ownership and conflict', type: 'behavioural', typeLabel: 'Behavioural', date: '12 Nov', month: 'Nov', time: '18:00', duration: '15 min', minutes: 15, score: 66, status: 'scored', questions: '5 questions' },
  { id: 's-1061', title: 'REST APIs and auth', type: 'backend', typeLabel: 'Backend & APIs', date: '6 Nov', month: 'Nov', time: '20:30', duration: '30 min', minutes: 30, score: 59, status: 'scored', jd: 'Associate Software Engineer · B2B SaaS, Pune', questions: '8 questions' },
  { id: 's-1052', title: 'Design a canteen pre-order system', type: 'sysdesign', typeLabel: 'Fresher system design', date: '30 Oct', month: 'Oct', time: '16:40', duration: '30 min', minutes: 30, score: 34, status: 'scored', questions: '1 problem, 6 follow-ups' },
  { id: 's-1043', title: 'First baseline · Technical', type: 'technical', typeLabel: 'Technical, mixed', date: '22 Oct', month: 'Oct', time: '21:15', duration: '29 min', minutes: 29, score: 47, status: 'scored', questions: '9 questions' },
]

/* ---------------------------------------------------------------- setup preview */

const segmentsByType: Record<InterviewType, string[]> = {
  technical: ['QuickBite: order flow and the state machine', 'Backend: one API design question', 'OOP: a short class design'],
  fullloop: ['QuickBite: order flow and the state machine', 'DSA: one medium problem, spoken', 'Backend: idempotent POST endpoints', 'HR: relocation and notice period'],
  dsa: ['Warm-up: two-sum style hashing', 'Sliding window on a string', 'One graph problem (BFS)'],
  sysdesign: ['Requirements for a canteen pre-order system', 'Data model and order states', 'What breaks at 400 orders in the lunch rush'],
  dbms: ['Normalisation using QuickBite’s tables', 'Indexing: composite indexes and when they are skipped', 'Transactions and isolation levels'],
  os: ['Processes vs threads', 'CPU scheduling with a worked example', 'Deadlock: conditions and prevention'],
  cn: ['What happens when you type a URL', 'TCP handshake and why three steps', 'DNS caching and TTL'],
  oop: ['SOLID with an example from your code', 'Composition vs inheritance', 'Design a parking-lot class model'],
  backend: ['REST resource design for orders', 'Auth: sessions vs JWT', 'Idempotency keys and retries'],
  project: ['QuickBite: architecture in two minutes', 'Your contribution vs your teammates’', 'Redis: why, and what you would change'],
  hr: ['Tell me about yourself (90 seconds)', 'Relocation and shifts', 'Why this company, why backend'],
  behavioural: ['A time you disagreed with a teammate', 'A deadline you missed', 'Something you owned end to end'],
}

const weakSegments: Record<string, string> = {
  'DBMS': 'DBMS: indexing and isolation levels',
  'Operating Systems': 'OS: scheduling and deadlocks',
  'System Design': 'System design: a rate limiter for order creation',
}

export function previewPlan(opts: { type: InterviewType; minutes: number; weak: string[]; jd: string | null }) {
  const base = segmentsByType[opts.type]
  const coreTypes: InterviewType[] = ['technical', 'fullloop', 'project', 'backend', 'sysdesign']
  let segs = [...base]
  if (opts.weak.length && coreTypes.includes(opts.type)) {
    const extra = opts.weak.map(w => weakSegments[w]).filter(Boolean)
    segs = [segs[0], ...extra, ...segs.slice(1)]
  }
  const perQ = opts.type === 'dsa' ? 9 : opts.type === 'sysdesign' ? 6 : 3.3
  const questions = Math.max(3, Math.round(opts.minutes / perQ))
  const maxSegs = Math.max(2, Math.min(segs.length, Math.round(opts.minutes / 6)))
  segs = segs.slice(0, maxSegs)
  const jd = linkedJDs.find(j => j.id === opts.jd)
  return { questions, segments: segs, jdFocus: jd?.focus ?? null, jdLabel: jd?.label ?? null }
}

/* ---------------------------------------------------------------- live room script */

export type ScriptStep =
  | { kind: 'ask'; q: number; section: string; text: string; at: string; followUp?: boolean }
  | { kind: 'answer'; text: string; at: string }

export const liveSections = ['Project', 'DBMS', 'OS', 'Backend', 'Wrap-up']

export const liveSession = {
  id: 's-1107',
  title: 'Backend SDE-1 · Technical, mixed',
  totalSeconds: 30 * 60,
  startSeconds: 9 * 60 + 16,
  totalQuestions: 9,
  /** Index into `liveScript` the demo starts at, and how many words of it are already spoken. */
  startStep: 7,
  startWords: 9,
}

export const liveScript: ScriptStep[] = [
  { kind: 'ask', q: 1, section: 'Project', at: '00:12', text: 'Let’s start with QuickBite. In two minutes, what does it do and who used it?' },
  { kind: 'answer', at: '00:20', text: 'It’s a pre-ordering system for our college canteen. Students order from their phone before the lecture ends and pick a pickup slot, and the canteen staff see a queue sorted by slot. About 900 students used it during the fest week.' },
  { kind: 'ask', q: 2, section: 'Project', at: '02:41', text: 'Which part of it did you build yourself, and which parts did your two teammates build?' },
  { kind: 'answer', at: '02:49', text: 'I did the backend: the Express API, the Postgres schema and the order flow. Rohan did the React app and Meera did the staff dashboard. I also set up the deployment on the college server.' },
  { kind: 'ask', q: 3, section: 'Project', at: '05:10', text: 'You mentioned slots. How did you decide how many orders fit in one five-minute slot?' },
  { kind: 'answer', at: '05:18', text: 'We started with a fixed 25 per slot after watching the counter for two days. Then I made it configurable per item category, because dosas take longer than samosas, so a slot with many dosas fills up faster.' },
  { kind: 'ask', q: 4, section: 'Project', at: '09:02', text: 'Your resume says you designed the order state machine. What states can an order be in, and which transitions are not allowed?' },
  { kind: 'answer', at: '09:11', text: 'So an order starts as PLACED, then the canteen accepts it and it moves to PREPARING, then READY, and finally PICKED_UP. It can only be CANCELLED from PLACED. The status is a Postgres column with a check constraint, and every transition is one UPDATE with a WHERE on the current status, so if two staff phones tap Ready at the same time, the second update hits zero rows and we show "already updated".' },
  { kind: 'ask', q: 5, section: 'Project', at: '12:30', followUp: true, text: 'You said Redis rate-limits order creation. What happens when two orders for the last samosa arrive in the same millisecond?' },
  { kind: 'answer', at: '12:41', text: 'Hmm. The rate limit is per user, so it wouldn’t stop that... I think both would go through and we’d oversell by one. We’d need to decrement the stock inside the database, either SELECT FOR UPDATE on the item row, or a conditional UPDATE where stock is greater than zero.' },
  { kind: 'ask', q: 5, section: 'Project', at: '13:20', followUp: true, text: 'Fair. Which of those two would you pick at 400 orders in the lunch rush, and why?' },
  { kind: 'answer', at: '13:27', text: 'The conditional UPDATE. It’s one statement and it doesn’t hold a row lock while the app does other work, so the hot item row is locked for less time. If it updates zero rows, the item is sold out and we return a 409.' },
  { kind: 'ask', q: 6, section: 'DBMS', at: '14:05', text: 'Let’s move to databases. The orders table has about two lakh rows and the staff queue query filters on status and slot. How would you decide which index to add?' },
  { kind: 'answer', at: '14:14', text: 'I’d run EXPLAIN ANALYZE on the queue query first. If it’s a sequential scan, I’d add a composite index on status and slot time, with status first because the query always has an equality on status...' },
]
