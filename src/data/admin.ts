/**
 * Mock data for the internal admin console. Early-stage numbers: a few
 * thousand users, a couple of hundred paying. Provider names are generic on
 * purpose; the architecture is provider-independent.
 */

/* ------------------------------------------------------------------ overview */

import { dimensions as sharedDims, weights as sharedWeights, type InterviewType } from './rubric'

export const days14 = ['24 Nov', '25', '26', '27', '28', '29', '30', '1 Dec', '2', '3', '4', '5', '6', '7']

export const overview = {
  kpis: [
    { label: 'Registered users', value: '4,812', sub: '+386 in the last 7 days' },
    { label: 'Activated', value: '61.4%', sub: 'finished onboarding + 1 interview' },
    { label: 'Paying', value: '212', sub: '4.4% of users · 9 churned in Nov' },
    { label: 'MRR', value: '₹75,640', sub: 'incl. GST · ₹64,100 net' },
  ],
  interviewsPerDay: [312, 344, 298, 331, 377, 402, 289, 356, 389, 421, 447, 468, 391, 173],
  signupsPerDay: [41, 52, 48, 39, 63, 71, 44, 58, 66, 49, 54, 61, 47, 18],
  funnel: [
    { step: 'Signed up (30 days)', n: 1641 },
    { step: 'Uploaded a resume', n: 1288 },
    { step: 'Finished onboarding', n: 1102 },
    { step: 'Completed first interview', n: 1007 },
    { step: 'Opened the report', n: 912 },
    { step: 'Second interview within 7 days', n: 538 },
    { step: 'Paid (plan or pack)', n: 97 },
  ],
  revenueMix: [
    { label: 'Pro monthly', count: 131, mrr: 52269 },
    { label: 'Placement Pass', count: 63, mrr: 18884 },
    { label: 'Pro yearly', count: 18, mrr: 4487 },
  ],
  health: [
    { label: 'Avg interview length', value: '22.4 min', note: 'target 20–30' },
    { label: 'Reports failed (7d)', value: '1.8%', note: '24 of 1,312', tone: 'warn' as const },
    { label: 'Median report time', value: '2 min 41 s', note: 'p95 6 min 05 s' },
    { label: 'Question review queue', value: '47', note: '12 older than 5 days', tone: 'warn' as const },
    { label: 'Interviews abandoned', value: '9.6%', note: 'before question 3' },
    { label: 'Support tickets open', value: '14', note: '3 billing' },
  ],
  alerts: [
    { level: 'bad' as const, time: '11:52', title: 'STT provider A error rate 4.1% (threshold 2%)', body: 'Timeouts on audio chunks over 28 s. 31% of live STT traffic moved to provider B automatically at 11:58.', link: '/admin/usage' },
    { level: 'warn' as const, time: '09:20', title: 'Report generation retries up 3×', body: 'Evaluation step hitting rate limits on LLM provider A between 8:30 and 9:15 (morning campus-lab peak).', link: '/admin/usage' },
    { level: 'warn' as const, time: 'Yesterday', title: '6 broken links across 5 learning items', body: 'Mostly external docs that moved. Owners notified.', link: '/admin/content' },
    { level: 'info' as const, time: 'Yesterday', title: 'Rubric v4 draft ready for calibration', body: 'Needs 40 double-scored transcripts before it can go live.', link: '/admin/rubrics' },
  ],
}

/* ------------------------------------------------------------------ questions */

export type QStatus = 'draft' | 'review' | 'approved' | 'retired'
export type QSource = 'AI generated' | 'Author' | 'User report'
export type QFlag = 'ambiguous' | 'duplicate' | 'factually wrong' | 'too long' | 'leaks answer'
export interface AdminQuestion {
  id: string; text: string; subject: string; subtopic: string; difficulty: 'Easy' | 'Medium' | 'Hard'
  status: QStatus; source: QSource; flags: QFlag[]; reports: number; asked: number; avgScore: number | null
  updated: string; owner: string; points: string[]; rubric: string; history: { who: string; when: string; what: string }[]
}

export const questions: AdminQuestion[] = [
  { id: 'Q-2291', text: 'Why would a composite index on (user_id, created_at) beat two single-column indexes for "latest 20 orders of a user"?', subject: 'DBMS', subtopic: 'Indexing', difficulty: 'Medium', status: 'review', source: 'AI generated', flags: [], reports: 0, asked: 0, avgScore: null, updated: '7 Dec', owner: 'Ritika S.',
    points: ['Leftmost-prefix rule: index serves the user_id filter and the ORDER BY', 'Avoids a separate sort step', 'Two single indexes would need an index merge or a filesort', 'Mentions covering index if SELECT list is small'], rubric: 'Technical correctness v3', history: [{ who: 'Generator', when: '7 Dec 08:10', what: 'Created from DBMS > Indexing seed set' }] },
  { id: 'Q-2288', text: 'Explain the difference between a process and a thread.', subject: 'Operating Systems', subtopic: 'Processes', difficulty: 'Easy', status: 'review', source: 'AI generated', flags: ['duplicate'], reports: 0, asked: 0, avgScore: null, updated: '7 Dec', owner: 'Ritika S.',
    points: ['Separate vs shared address space', 'Threads share heap and globals, not stack or registers', 'Context switch cost', 'Example: browser tabs vs threads in a server'], rubric: 'Concept clarity v3', history: [{ who: 'Dedup check', when: '7 Dec 08:11', what: '0.94 similarity with Q-0412 (approved)' }] },
  { id: 'Q-2274', text: 'Your QuickBite-style ordering service double-books a pickup slot under load. Walk through how you would find and fix it.', subject: 'Backend & APIs', subtopic: 'Concurrency', difficulty: 'Hard', status: 'review', source: 'Author', flags: [], reports: 0, asked: 0, avgScore: null, updated: '6 Dec', owner: 'Karan M.',
    points: ['Reproduce with concurrent requests', 'Identify read-then-write race', 'SELECT … FOR UPDATE, unique constraint or atomic decrement in Redis', 'Discuss idempotency keys on retries'], rubric: 'Problem solving v3', history: [{ who: 'Karan M.', when: '6 Dec 17:40', what: 'Submitted for review' }] },
  { id: 'Q-1980', text: 'What happens when you type a URL into the browser and press enter?', subject: 'Computer Networks', subtopic: 'HTTP/DNS', difficulty: 'Medium', status: 'approved', source: 'Author', flags: ['too long'], reports: 3, asked: 1842, avgScore: 58, updated: '2 Dec', owner: 'Karan M.',
    points: ['DNS resolution and caching layers', 'TCP handshake, TLS handshake', 'HTTP request/response', 'Rendering is out of scope unless asked'], rubric: 'Technical correctness v3', history: [{ who: '3 users', when: 'Nov', what: 'Reported: expected answer too broad for 3 minutes' }] },
  { id: 'Q-2102', text: 'In a B-tree index, deleting a key always triggers a merge of sibling nodes. True or false? Explain.', subject: 'DBMS', subtopic: 'Indexing', difficulty: 'Medium', status: 'approved', source: 'AI generated', flags: ['factually wrong'], reports: 7, asked: 611, avgScore: 41, updated: '5 Dec', owner: 'Ritika S.',
    points: ['False: merge only on underflow below minimum occupancy', 'Redistribution from sibling is tried first', 'Many engines defer merges entirely'], rubric: 'Technical correctness v3', history: [{ who: '7 users', when: '1–5 Dec', what: 'Reported: evaluator marked "false" answers as wrong' }, { who: 'Ritika S.', when: '5 Dec', what: 'Confirmed: expected point 1 was inverted in v2 of the answer key' }] },
  { id: 'Q-2240', text: 'Tell me about a time you had to learn something quickly for a project.', subject: 'Behavioural', subtopic: 'Learning', difficulty: 'Easy', status: 'approved', source: 'Author', flags: [], reports: 0, asked: 2933, avgScore: 67, updated: '19 Nov', owner: 'Neha P.',
    points: ['Specific situation and deadline', 'How they learned (sources, people)', 'Result with a measurable outcome', 'Reflection'], rubric: 'Behavioural (STAR) v3', history: [] },
  { id: 'Q-2263', text: 'Design a URL shortener for a college fest with 20,000 attendees.', subject: 'System Design', subtopic: 'Fresher design', difficulty: 'Medium', status: 'draft', source: 'Author', flags: [], reports: 0, asked: 0, avgScore: null, updated: '4 Dec', owner: 'Karan M.',
    points: ['Clarify read/write ratio and lifetime', 'ID generation: base62 counter vs hash', 'Storage choice and cache', 'Scope is deliberately small: no sharding needed'], rubric: 'System design (fresher) v3', history: [] },
  { id: 'Q-2251', text: 'Which is faster, an array or a linked list?', subject: 'DSA', subtopic: 'Arrays & lists', difficulty: 'Easy', status: 'review', source: 'User report', flags: ['ambiguous'], reports: 4, asked: 1204, avgScore: 52, updated: '3 Dec', owner: 'Neha P.',
    points: ['Depends on operation: random access vs insert at known node', 'Cache locality favours arrays in practice'], rubric: 'Concept clarity v3', history: [{ who: '4 users', when: 'Nov', what: 'Reported: "faster at what?"' }] },
  { id: 'Q-2219', text: 'Implement an LRU cache with O(1) get and put.', subject: 'DSA', subtopic: 'Hashing', difficulty: 'Medium', status: 'approved', source: 'Author', flags: [], reports: 1, asked: 1577, avgScore: 55, updated: '28 Nov', owner: 'Karan M.',
    points: ['HashMap + doubly linked list', 'Move-to-front on get', 'Evict tail on capacity', 'Edge cases: capacity 1, updating existing key'], rubric: 'Problem solving v3', history: [] },
  { id: 'Q-2296', text: 'Explain ACID with an example where isolation matters for a UPI-style payment.', subject: 'DBMS', subtopic: 'Transactions', difficulty: 'Medium', status: 'draft', source: 'AI generated', flags: ['leaks answer'], reports: 0, asked: 0, avgScore: null, updated: '7 Dec', owner: 'Ritika S.',
    points: ['Each property in one line', 'Lost update or dirty read example', 'Isolation levels at a high level'], rubric: 'Technical correctness v3', history: [] },
  { id: 'Q-1410', text: 'What is the difference between TCP and UDP?', subject: 'Computer Networks', subtopic: 'Transport', difficulty: 'Easy', status: 'retired', source: 'Author', flags: ['duplicate'], reports: 0, asked: 4120, avgScore: 74, updated: '12 Oct', owner: 'Karan M.',
    points: ['Connection, reliability, ordering', 'Use cases'], rubric: 'Concept clarity v2', history: [{ who: 'Karan M.', when: '12 Oct', what: 'Retired: replaced by Q-1988 (scenario-based)' }] },
  { id: 'Q-2283', text: 'Why are you interested in a product company rather than a service company?', subject: 'HR', subtopic: 'Motivation', difficulty: 'Easy', status: 'review', source: 'AI generated', flags: [], reports: 0, asked: 0, avgScore: null, updated: '6 Dec', owner: 'Neha P.',
    points: ['Honest reasons tied to own experience', 'No disparaging service companies', 'Connects to role being applied for'], rubric: 'HR v3', history: [] },
]

export const statusLabel: Record<QStatus, string> = { draft: 'Draft', review: 'In review', approved: 'Approved', retired: 'Retired' }

/* ------------------------------------------------------------------ rubrics */

/** Rubric names and weights come from src/data/rubric.ts (shared with the report and landing page). */
export const rubricDimensions: string[] = sharedDims.map(d => d.name)
export const interviewTypes = Object.keys(sharedWeights) as InterviewType[]

/** weight of each dimension per interview type; 0 means not assessed */
export const rubricWeights: Record<string, number[]> = Object.fromEntries(
  interviewTypes.map(t => [t, sharedDims.map(d => sharedWeights[t][d.key])]),
)

export type Band = { range: string; level: string; descriptor: string }
export const rubricBands: Record<'v3' | 'v4', Record<string, Band[]>> = {
  v3: {
    'Technical correctness': [
      { range: '0–29', level: 'Incorrect', descriptor: 'Core claim is wrong or the answer does not address the question.' },
      { range: '30–49', level: 'Partly correct', descriptor: 'Some correct statements, but at least one important error that would mislead.' },
      { range: '50–69', level: 'Correct, shallow', descriptor: 'No errors, but stays at definition level; misses the key mechanism.' },
      { range: '70–84', level: 'Correct and explained', descriptor: 'Explains the mechanism and when it applies. Minor gaps only.' },
      { range: '85–100', level: 'Strong', descriptor: 'Correct, explains trade-offs and edge cases unprompted.' },
    ],
    'Specificity': [
      { range: '0–29', level: 'Generic', descriptor: 'Could apply to any project or candidate.' },
      { range: '30–49', level: 'Some detail', descriptor: 'Names tools but not what they did with them.' },
      { range: '50–69', level: 'Specific', descriptor: 'Concrete actions, but outcomes are vague.' },
      { range: '70–84', level: 'Evidenced', descriptor: 'Concrete actions and outcomes with numbers or artefacts.' },
      { range: '85–100', level: 'Verifiable', descriptor: 'Numbers come with how they were measured.' },
    ],
  },
  v4: {
    'Technical correctness': [
      { range: '0–24', level: 'Incorrect', descriptor: 'Core claim is wrong or the answer does not address the question.' },
      { range: '25–44', level: 'Partly correct', descriptor: 'Some correct statements, but at least one error an interviewer would stop on.' },
      { range: '45–64', level: 'Correct, shallow', descriptor: 'No errors, but stays at definition level; misses the key mechanism.' },
      { range: '65–84', level: 'Correct and explained', descriptor: 'Explains the mechanism and when it applies. Minor gaps only. Follow-up answers count toward this band.' },
      { range: '85–100', level: 'Strong', descriptor: 'Correct, explains trade-offs and edge cases unprompted.' },
    ],
    'Specificity': [
      { range: '0–29', level: 'Generic', descriptor: 'Could apply to any project or candidate.' },
      { range: '30–49', level: 'Some detail', descriptor: 'Names tools but not what they did with them.' },
      { range: '50–69', level: 'Specific', descriptor: 'Concrete actions, but outcomes are vague.' },
      { range: '70–84', level: 'Evidenced', descriptor: 'Concrete actions and outcomes with numbers or artefacts.' },
      { range: '85–100', level: 'Verifiable', descriptor: 'Numbers come with how they were measured, and the candidate states the limits of the measurement.' },
    ],
  },
}
export const rubricVersions = [
  { v: 'v4', state: 'Draft', by: 'Neha P.', date: '5 Dec 2026', note: 'Lower band edges for correctness; credit follow-up answers; specificity top band asks for measurement limits.', agreement: '0.71 κ on 22 of 40 transcripts' },
  { v: 'v3', state: 'Live', by: 'Karan M.', date: '18 Oct 2026', note: 'Added Ownership for Resume Defense; split Clarity from Structure.', agreement: '0.78 κ on 40 transcripts' },
  { v: 'v2', state: 'Archived', by: 'Karan M.', date: '2 Sep 2026', note: 'First version with banded descriptors.', agreement: '0.64 κ' },
]

/* ------------------------------------------------------------------ content */

export interface ContentItem {
  id: string; title: string; kind: 'Article' | 'Video' | 'External link' | 'Practice set'; subject: string; competencies: string[]
  status: 'Published' | 'In review' | 'Draft' | 'Needs update'; owner: string; lastReviewed: string; monthsSince: number
  links: number; broken: number; views30d: number; helpful: number | null
}
export const content: ContentItem[] = [
  { id: 'c-101', title: 'How B+ trees make range queries cheap', kind: 'Article', subject: 'DBMS', competencies: ['Indexing'], status: 'Published', owner: 'Ritika S.', lastReviewed: '14 Nov 2026', monthsSince: 0, links: 6, broken: 0, views30d: 1840, helpful: 91 },
  { id: 'c-102', title: 'Normalisation up to 3NF with one running example', kind: 'Article', subject: 'DBMS', competencies: ['Schema design'], status: 'Published', owner: 'Ritika S.', lastReviewed: '2 Jun 2026', monthsSince: 6, links: 4, broken: 1, views30d: 1122, helpful: 84 },
  { id: 'c-103', title: 'Use The Index, Luke: chapter 2', kind: 'External link', subject: 'DBMS', competencies: ['Indexing'], status: 'Published', owner: 'Ritika S.', lastReviewed: '30 Sep 2026', monthsSince: 2, links: 1, broken: 0, views30d: 960, helpful: 88 },
  { id: 'c-104', title: 'Deadlock: the four conditions and how to break each', kind: 'Article', subject: 'Operating Systems', competencies: ['Concurrency'], status: 'Needs update', owner: 'Karan M.', lastReviewed: '11 Apr 2026', monthsSince: 8, links: 5, broken: 2, views30d: 702, helpful: 72 },
  { id: 'c-105', title: 'Process vs thread, with a web server example', kind: 'Article', subject: 'Operating Systems', competencies: ['Processes'], status: 'Published', owner: 'Karan M.', lastReviewed: '21 Oct 2026', monthsSince: 1, links: 3, broken: 0, views30d: 1310, helpful: 89 },
  { id: 'c-106', title: 'TCP handshake and why it is three steps', kind: 'Video', subject: 'Computer Networks', competencies: ['Transport'], status: 'Published', owner: 'Karan M.', lastReviewed: '8 May 2026', monthsSince: 7, links: 2, broken: 1, views30d: 540, helpful: 79 },
  { id: 'c-107', title: 'Rate limiting: token bucket vs sliding window', kind: 'Article', subject: 'Backend & APIs', competencies: ['API design', 'Redis'], status: 'In review', owner: 'Karan M.', lastReviewed: '—', monthsSince: 0, links: 7, broken: 0, views30d: 0, helpful: null },
  { id: 'c-108', title: 'Answering "tell me about yourself" for a fresher backend role', kind: 'Article', subject: 'HR', competencies: ['Self-introduction'], status: 'Published', owner: 'Neha P.', lastReviewed: '3 Nov 2026', monthsSince: 1, links: 0, broken: 0, views30d: 2204, helpful: 93 },
  { id: 'c-109', title: 'STAR answers: 12 worked examples from campus projects', kind: 'Practice set', subject: 'Behavioural', competencies: ['STAR'], status: 'Published', owner: 'Neha P.', lastReviewed: '19 Mar 2026', monthsSince: 8, links: 0, broken: 0, views30d: 830, helpful: 81 },
  { id: 'c-110', title: 'MIT 6.033 notes: deadlock', kind: 'External link', subject: 'Operating Systems', competencies: ['Concurrency'], status: 'Published', owner: 'Karan M.', lastReviewed: '1 Aug 2026', monthsSince: 4, links: 1, broken: 1, views30d: 212, helpful: 70 },
  { id: 'c-111', title: 'LRU cache: from brute force to O(1)', kind: 'Practice set', subject: 'DSA', competencies: ['Hashing', 'Linked lists'], status: 'Published', owner: 'Karan M.', lastReviewed: '26 Nov 2026', monthsSince: 0, links: 2, broken: 0, views30d: 1475, helpful: 90 },
  { id: 'c-112', title: 'Fresher system design: what interviewers actually expect', kind: 'Article', subject: 'System Design', competencies: ['Scoping'], status: 'Draft', owner: 'Neha P.', lastReviewed: '—', monthsSince: 0, links: 9, broken: 1, views30d: 0, helpful: null },
]
export const brokenLinks = [
  { item: 'c-104', url: 'https://pages.cs.example.edu/~os/notes/deadlock.pdf', code: '404', since: '4 Dec' },
  { item: 'c-104', url: 'https://docs.example.org/locks/ordering', code: '301 → 404', since: '4 Dec' },
  { item: 'c-102', url: 'https://db-course.example.edu/lec7', code: 'Timeout', since: '6 Dec' },
  { item: 'c-106', url: 'https://video.example.com/watch?v=tcp3way', code: '410', since: '1 Dec' },
  { item: 'c-110', url: 'https://ocw.example.edu/6-033/deadlock', code: '404', since: '29 Nov' },
  { item: 'c-112', url: 'https://blog.example.dev/shortener', code: 'DNS', since: '7 Dec' },
]

/* ------------------------------------------------------------------ users */

export interface AdminUser {
  id: string; name: string; email: string; college: string; plan: 'Free' | 'Pro' | 'Placement Pass'; cycle?: string
  interviews: number; limit: number | null; credits: number; lastActive: string; joined: string; spend: number
  recordingConsent: boolean; flags: string[]
}
export const adminUsers: AdminUser[] = [
  { id: 'u-4810', name: 'Ananya Kulkarni', email: 'ananya.k@student.example.in', college: 'MIT-WPU, Pune', plan: 'Free', interviews: 2, limit: 3, credits: 0, lastActive: 'Today 9:04', joined: '14 Aug 2026', spend: 149, recordingConsent: true, flags: [] },
  { id: 'u-4791', name: 'Rohan Deshmukh', email: 'rohan.d@example.in', college: 'COEP, Pune', plan: 'Pro', cycle: 'monthly', interviews: 17, limit: 30, credits: 0, lastActive: 'Today 8:41', joined: '2 Sep 2026', spend: 1197, recordingConsent: true, flags: [] },
  { id: 'u-4655', name: 'Sneha Iyer', email: 'sneha.iyer@example.in', college: 'SSN, Chennai', plan: 'Placement Pass', interviews: 41, limit: 30, credits: 0, lastActive: 'Yesterday', joined: '20 Aug 2026', spend: 1199, recordingConsent: false, flags: ['Heavy use'] },
  { id: 'u-4702', name: 'Mohammed Faizan', email: 'faizan.m@example.in', college: 'JNTU, Hyderabad', plan: 'Free', interviews: 3, limit: 3, credits: 4, lastActive: 'Today 7:15', joined: '9 Sep 2026', spend: 149, recordingConsent: true, flags: [] },
  { id: 'u-4417', name: 'Priya Nair', email: 'priya.nair@example.in', college: 'NIT Calicut', plan: 'Pro', cycle: 'yearly', interviews: 9, limit: 30, credits: 0, lastActive: '3 Dec', joined: '11 Aug 2026', spend: 2999, recordingConsent: true, flags: [] },
  { id: 'u-4799', name: 'Aditya Rao', email: 'aditya.rao@example.in', college: 'RVCE, Bengaluru', plan: 'Free', interviews: 1, limit: 3, credits: 0, lastActive: '5 Dec', joined: '29 Nov 2026', spend: 0, recordingConsent: false, flags: [] },
  { id: 'u-4588', name: 'Kavya Reddy', email: 'kavya.r@example.in', college: 'VIT, Vellore', plan: 'Pro', cycle: 'monthly', interviews: 22, limit: 30, credits: 0, lastActive: 'Today 9:30', joined: '24 Aug 2026', spend: 1596, recordingConsent: true, flags: ['Refund requested'] },
  { id: 'u-4733', name: 'Harshit Agarwal', email: 'harshit.a@example.in', college: 'LNMIIT, Jaipur', plan: 'Placement Pass', interviews: 12, limit: 30, credits: 0, lastActive: '6 Dec', joined: '18 Sep 2026', spend: 1199, recordingConsent: true, flags: [] },
  { id: 'u-4802', name: 'Tanvi Joshi', email: 'tanvi.j@example.in', college: 'PICT, Pune', plan: 'Free', interviews: 0, limit: 3, credits: 0, lastActive: '2 Dec', joined: '2 Dec 2026', spend: 0, recordingConsent: false, flags: ['Not activated'] },
  { id: 'u-4390', name: 'Siddharth Menon', email: 'sid.menon@example.in', college: 'Graduated 2025 · TCS', plan: 'Pro', cycle: 'monthly', interviews: 6, limit: 30, credits: 0, lastActive: '30 Nov', joined: '6 Aug 2026', spend: 1596, recordingConsent: true, flags: ['Payment failed'] },
]
export const userUsageDetail = [
  { date: '6 Dec', what: 'Technical interview, 32 min', cost: '₹12.10' },
  { date: '3 Dec', what: 'Resume Defense, 24 min', cost: '₹10.85' },
  { date: '3 Dec', what: 'Resume v4 parsed', cost: '₹0.92' },
  { date: '29 Nov', what: 'DBMS subject interview, 20 min (pack credit)', cost: '₹8.40' },
]

/* ------------------------------------------------------------------ usage & cost */

export const costPerDay = [3410, 3790, 3390, 3720, 4260, 4610, 3240, 4050, 4420, 4880, 5140, 5390, 4470, 1990]

export const usageKpis = [
  { label: 'AI + infra cost, last 30 days', value: '₹1,18,420', sub: '62% of net revenue' },
  { label: 'Cost per interview', value: '₹11.40', sub: 'avg, incl. report · was ₹13.10 in Oct' },
  { label: 'Cost per active user', value: '₹38.60', sub: '30-day actives: 3,068' },
  { label: 'Tokens, last 30 days', value: '412M', sub: '71% input · 29% output' },
]

export const costByFeature = [
  { feature: 'Live interview (STT + TTS + turn LLM)', share: 41, perInterview: 4.67, note: 'STT is 58% of this' },
  { feature: 'Evaluation (per-answer scoring)', share: 24, perInterview: 2.74, note: '2 passes, second only if confidence < 0.7' },
  { feature: 'Report generation', share: 14, perInterview: 1.60, note: '' },
  { feature: 'Question generation', share: 9, perInterview: 1.03, note: 'cached per resume + JD' },
  { feature: 'Resume parsing + ATS', share: 5, perInterview: 0.57, note: 'per parse: ₹0.92' },
  { feature: 'Embeddings / RAG', share: 3, perInterview: 0.34, note: '' },
  { feature: 'Storage + egress', share: 4, perInterview: 0.45, note: '' },
]

export const byProvider = [
  { capability: 'LLM', provider: 'LLM provider A (large)', role: 'Active', tokens: '228M', cost: '₹52,300', errors: '0.6%' },
  { capability: 'LLM', provider: 'LLM provider A (small)', role: 'Active', tokens: '131M', cost: '₹6,120', errors: '0.3%' },
  { capability: 'LLM', provider: 'LLM provider B', role: 'Fallback', tokens: '38M', cost: '₹9,870', errors: '0.9%' },
  { capability: 'Embeddings', provider: 'Embedding provider A', role: 'Active', tokens: '15M', cost: '₹410', errors: '0.0%' },
  { capability: 'STT', provider: 'STT provider A', role: 'Degraded', tokens: '61,200 min', cost: '₹24,480', errors: '4.1%' },
  { capability: 'STT', provider: 'STT provider B', role: 'Fallback (31% traffic)', tokens: '9,800 min', cost: '₹4,610', errors: '0.8%' },
  { capability: 'TTS', provider: 'TTS provider A', role: 'Active', tokens: '9.4M chars', cost: '₹11,750', errors: '0.2%' },
  { capability: 'TTS', provider: 'TTS provider B', role: 'Standby', tokens: '—', cost: '₹0', errors: '—' },
]

export const capabilities = [
  { name: 'Turn generation', active: 'LLM provider A (large)', fallback: 'LLM provider B', state: 'ok' as const, switched: '—' },
  { name: 'Answer evaluation', active: 'LLM provider A (large)', fallback: 'LLM provider B', state: 'warn' as const, switched: 'Rate-limited 8:30–9:15' },
  { name: 'Question generation', active: 'LLM provider A (small)', fallback: 'LLM provider A (large)', state: 'ok' as const, switched: '—' },
  { name: 'Speech to text', active: 'STT provider A', fallback: 'STT provider B', state: 'bad' as const, switched: 'Partial failover 11:58' },
  { name: 'Text to speech', active: 'TTS provider A', fallback: 'TTS provider B', state: 'ok' as const, switched: '—' },
  { name: 'Embeddings', active: 'Embedding provider A', fallback: 'none (re-index needed)', state: 'ok' as const, switched: '—' },
]

export const latency = [
  { stage: 'STT final transcript', p50: 420, p95: 1180, budget: 1200 },
  { stage: 'Next question (LLM)', p50: 910, p95: 2340, budget: 2500 },
  { stage: 'TTS first audio', p50: 260, p95: 610, budget: 800 },
  { stage: 'End-to-end turn', p50: 1710, p95: 3920, budget: 4000 },
  { stage: 'Per-answer evaluation', p50: 3800, p95: 9100, budget: 15000 },
  { stage: 'Full report', p50: 161000, p95: 365000, budget: 300000 },
]

export const jobs = [
  { queue: 'report-generate', depth: 18, oldest: '2 min', failed24h: 11, workers: '6/6' },
  { queue: 'answer-evaluate', depth: 142, oldest: '48 s', failed24h: 37, workers: '12/12' },
  { queue: 'resume-parse', depth: 3, oldest: '9 s', failed24h: 2, workers: '2/2' },
  { queue: 'embeddings-index', depth: 0, oldest: '—', failed24h: 0, workers: '1/1' },
  { queue: 'recording-transcode', depth: 26, oldest: '4 min', failed24h: 0, workers: '3/4' },
  { queue: 'retention-purge', depth: 0, oldest: '—', failed24h: 0, workers: 'nightly 02:00' },
]

export const storage = [
  { label: 'Recordings (object storage)', used: 1.84, unit: 'TB', note: '+212 GB this month' },
  { label: 'Transcripts + reports (DB)', used: 38, unit: 'GB', note: '' },
  { label: 'Resumes + JDs', used: 21, unit: 'GB', note: '' },
  { label: 'Vector index', used: 6.2, unit: 'GB', note: '1.9M chunks' },
]
