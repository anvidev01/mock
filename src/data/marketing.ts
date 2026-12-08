/**
 * Mock content for the marketing site, auth and onboarding.
 * Only describe what the product does today. Paid plans are not open.
 */
import type { Evidence } from '@/components/ui/primitives'
import { entitlements, prices } from '@/data/plans'

/* ---------------------------------------------------------------- Hero demo */

export interface SampleClaim {
  id: string
  text: string
  question: string
  answer: string
  followUp: string
  status: Evidence
  verdict: string
}

export const sampleClaims: SampleClaim[] = [
  {
    id: 'redis',
    text: 'Used Redis to rate-limit order creation',
    question: 'A student places their sixth order within a minute. What happens, step by step?',
    answer: 'So, we used Redis because it is fast, and the limit was five orders a minute. After that we return a 429 and the app shows a toast.',
    followUp: 'What key do you store, and what happens to a burst right at the minute boundary?',
    status: 'partial',
    verdict: 'Knows the limit and the status code. Has not shown the key design or the window.',
  },
  {
    id: 'index',
    text: 'Cut order-history load time with a composite index',
    question: 'Which columns are in the index, and why in that order?',
    answer: 'It is on created_at and user_id. I added both because we filter on both, so the order should not matter much.',
    followUp: 'The query filters one user and sorts by date. Which column would you put first now?',
    status: 'insufficient',
    verdict: 'Column order is the point of a composite index, and the answer says it does not matter.',
  },
  {
    id: 'auth',
    text: 'Built JWT login with refresh tokens',
    question: 'A phone is stolen. How do you end that session before the token expires?',
    answer: 'Access tokens live for fifteen minutes. Refresh tokens are stored hashed in a table, so I delete that row and the next refresh fails.',
    followUp: 'And for the fifteen minutes the access token is still valid?',
    status: 'demonstrated',
    verdict: 'Explains storage and revocation, and what a stateless token cannot do.',
  },
  {
    id: 'stock',
    text: 'Designed an order flow that never oversells',
    question: 'Two students order the last samosa at the same moment. What stops stock going below zero?',
    answer: 'I check if stock is above zero and then decrement it, and it is inside a transaction, so one of them will see zero.',
    followUp: 'Both transactions can read stock = 1. What does your UPDATE statement look like?',
    status: 'insufficient',
    verdict: 'Read-then-write still races under READ COMMITTED.',
  },
]

/* ---------------------------------------------------------------- Preparation loop */

export const jdMatch = {
  title: 'SDE-1, Backend · Bengaluru',
  match: 71,
  skills: [
    { skill: 'Java or Go', have: true },
    { skill: 'SQL, indexing', have: true },
    { skill: 'REST API design', have: true },
    { skill: 'Docker', have: true },
    { skill: 'Kafka or RabbitMQ', have: false },
    { skill: 'Idempotency in payments', have: false },
  ],
}

export const learningTasks = [
  { title: 'Fixed vs sliding window rate limiting', kind: 'Read', mins: 12, done: true },
  { title: 'Write a token bucket with Redis INCR and EXPIRE', kind: 'Build', mins: 40, done: false },
  { title: 'Transaction isolation levels, four spoken questions', kind: 'Practise', mins: 15, done: false },
]

/* ---------------------------------------------------------------- Interview picker */

export const interviewPicks: { id: string; label: string; minutes: number; about: string; questions: string[]; pro?: boolean }[] = [
  { id: 'tech', label: 'Technical', minutes: 20, about: 'Your projects, your stack and core subjects, weighted by the job description.', questions: ['Why Redis over an in-process cache for the menu?', 'How would you make a payment webhook idempotent?', 'A query on orders got slow at 40,000 rows. What do you check first?'] },
  { id: 'subject', label: 'Core subject', minutes: 15, about: 'One of DBMS, operating systems, networks or OOP.', questions: ['What does a B-tree index do with a two-column key?', 'Name the four conditions for deadlock, then break one.', 'What happens between typing a URL and seeing the page?'] },
  { id: 'dsa', label: 'DSA', minutes: 20, about: 'Say the approach and its cost before you write anything.', questions: ['Find the first non-repeating character in a stream.', 'Why is your solution O(n log n), and can you do better?', 'Which input breaks it?'] },
  { id: 'design', label: 'System design', minutes: 20, about: 'Scoped for a fresher: one service, real numbers.', questions: ['Design a URL shortener for one college.', 'Where do canteen orders queue at 1 pm?', 'What breaks first at ten times the traffic?'] },
  { id: 'hr', label: 'HR', minutes: 10, about: 'The round people forget to practise.', questions: ['Are you open to relocating?', 'Why a service company and not a product one?', 'Your CGPA dipped in the fifth semester. What happened?'] },
  { id: 'behave', label: 'Behavioural', minutes: 15, about: 'Specific stories, with what you did rather than what the team did.', questions: ['Tell me about a deadline you missed.', 'When did you disagree with a teammate?', 'What would you change about your last project?'] },
  { id: 'defense', label: 'Resume Defense', minutes: 20, pro: true, about: 'One project, claim by claim, until each has an evidence level.', questions: ['You wrote "improved performance". Measured how?', 'Which part of this did you build yourself?', 'What breaks if Redis is down?'] },
]

/* ---------------------------------------------------------------- Report */

export const evidenceRows: { dim: string; q: string; before: string; marked: string; after: string; note: string }[] = [
  { dim: 'correctness', q: 'Q6 · 16:50', before: 'I would first ', marked: 'check if stock is greater than zero and then decrement', after: ' it.', note: 'Two requests can both pass the check. A conditional UPDATE would close the gap.' },
  { dim: 'depth', q: 'Q6 · 16:50', before: 'And it is inside a transaction, ', marked: 'so... yeah', after: '.', note: 'Stopped one level down. No isolation level, no locking.' },
  { dim: 'problem', q: 'Q7 · 20:35', before: 'Oh, but if we also send the SMS then ', marked: 'the student gets two SMS', after: '.', note: 'Found the side effect on their own, after a hint about retries.' },
]

/* ---------------------------------------------------------------- Privacy and FAQ */

export const privacyPoints = [
  { k: 'Audio', v: 'Not stored. Speech is turned into text by your browser, and Mocklingo saves the text.' },
  { k: 'Transcripts', v: 'Kept so reports and progress work. You can delete all of them from Settings.' },
  { k: 'AI processing', v: 'Your resume and answers are sent to an AI model provider to write questions and reports.' },
  { k: 'Account', v: 'Export your data or delete your account from Settings.' },
]

export const homeFaq = [
  { q: 'Do I need a microphone?', a: 'No. You can type every answer. Voice uses your browser’s speech recognition, which works best in Chrome.' },
  { q: 'What is free?', a: `${entitlements.Free.interviewsPerMonth} interviews a month, up to ${entitlements.Free.maxMinutes} minutes each, with an overall score and notes on three answers.` },
  { q: 'Can I pay for more?', a: 'Not yet. Paid plans aren’t open, so there is nothing to buy today. The Pricing page shows what we plan to charge.' },
  { q: 'Is the score a hiring prediction?', a: 'No. It is automatic practice feedback against a rubric, and it can be wrong. Read the quote next to it and judge.' },
]

/* ---------------------------------------------------------------- Pricing */

export type Billing = 'monthly' | 'yearly'

const pro = entitlements.Pro

export const plans = [
  {
    id: 'free', name: 'Free', blurb: 'Enough to find out whether spoken practice helps you.',
    price: { monthly: 0, yearly: 0 }, unit: { monthly: 'no card', yearly: 'no card' },
    features: [`${entitlements.Free.interviewsPerMonth} interviews a month, up to ${entitlements.Free.maxMinutes} minutes each`, 'Voice or typed answers', 'Resume analysis and job description match, 1 each a month', 'Overall score and notes on 3 answers'],
  },
  {
    id: 'pro', name: 'Pro', blurb: 'Planned, for steady practice through a semester.',
    price: { monthly: prices.proMonthly, yearly: prices.proYearly }, unit: { monthly: 'a month', yearly: 'a year' },
    features: [`${pro.interviewsPerMonth} interviews a month, up to ${pro.maxMinutes} minutes each`, 'Resume Defense', 'Full report on every answer', 'Learning plan and reassessment', 'Unlimited resume versions and JD matches'],
  },
  {
    id: 'pass', name: 'Placement Pass', blurb: 'Planned, one payment for one placement season.',
    price: { monthly: prices.placementPass, yearly: prices.placementPass }, unit: { monthly: `for ${prices.placementPassMonths} months`, yearly: `for ${prices.placementPassMonths} months` },
    features: [`Everything in Pro for ${prices.placementPassMonths} months`, 'No renewal'],
  },
]

type Cell = string | boolean
export const comparison: { group: string; rows: { label: string; free: Cell; pro: Cell; pass: Cell }[] }[] = [
  {
    group: 'Interviews',
    rows: [
      { label: 'Interviews per month', free: '3', pro: '40', pass: '40' },
      { label: 'Maximum length', free: '20 min', pro: '45 min', pass: '45 min' },
      { label: 'Voice (browser speech recognition)', free: true, pro: true, pass: true },
      { label: 'Typed answers', free: true, pro: true, pass: true },
      { label: 'Resume Defense', free: false, pro: true, pass: true },
    ],
  },
  {
    group: 'Resume and job descriptions',
    rows: [
      { label: 'Resume analyses per month', free: '1', pro: 'Unlimited', pass: 'Unlimited' },
      { label: 'Resume versions kept', free: '2', pro: 'Unlimited', pass: 'Unlimited' },
      { label: 'JD matches per month', free: '1', pro: 'Unlimited', pass: 'Unlimited' },
    ],
  },
  {
    group: 'Reports and learning',
    rows: [
      { label: 'Overall score', free: true, pro: true, pass: true },
      { label: 'Feedback quoting your words', free: '3 answers', pro: 'Every answer', pass: 'Every answer' },
      { label: 'Dimension scores', free: false, pro: true, pass: true },
      { label: 'Learning plan', free: false, pro: true, pass: true },
      { label: 'Reassessment interviews', free: false, pro: true, pass: true },
    ],
  },
]

export const faq = [
  { q: 'Can I buy Pro today?', a: 'No. Paid plans aren’t open yet and the site takes no payments. The prices here are what we plan to charge, and they may change before launch.' },
  { q: 'What counts as one interview?', a: 'A session that runs for at least 5 minutes. Shorter ones do not use up your monthly allowance.' },
  { q: 'When does the allowance reset?', a: 'Free interviews are counted per calendar month. Unused ones do not carry over.' },
  { q: 'Does voice work in every browser?', a: 'Voice uses the browser’s speech recognition, which works best in Chrome. If it is not available, type your answers instead.' },
]

/* ---------------------------------------------------------------- Onboarding */

export const onboardingOptions = {
  years: ['2nd year', '3rd year', 'Final year', 'Graduated, looking', 'Working, switching'],
  graduation: ['2026', '2027', '2028', '2029'],
  degrees: ['B.Tech / B.E.', 'M.Tech / M.E.', 'BCA', 'MCA', 'B.Sc CS / IT', 'Other'],
  roles: ['Backend', 'Frontend', 'Full-stack', 'SDE (general)', 'Data / ML', 'DevOps'],
  companyTypes: [
    { id: 'product', label: 'Product companies', hint: 'Longer loops, DSA and design heavy' },
    { id: 'service', label: 'Service companies', hint: 'Mass hiring, aptitude, HR, fundamentals' },
    { id: 'startup', label: 'Startups', hint: 'Project depth, practical backend questions' },
  ],
  timelines: [
    { id: 'now', label: 'Interviews in the next 2 weeks' },
    { id: 'season', label: 'Campus season, 1–3 months away' },
    { id: 'later', label: 'More than 3 months away' },
    { id: 'offcampus', label: 'Off-campus, applying as I go' },
  ],
  paces: [
    { id: 'patient', label: 'Patient', hint: 'Waits longer before following up' },
    { id: 'standard', label: 'Standard', hint: 'Like most campus panels' },
    { id: 'brisk', label: 'Brisk', hint: 'Interrupts long answers, like a product-company round' },
  ],
  dailyGoals: [15, 30, 45, 60],
}

export const sampleJD = `SDE-1, Backend (0–1 years)
Bengaluru · Hybrid

What you'll do
- Build and own REST services for payouts and reconciliation in Java (Spring Boot)
- Write SQL that holds up at a few million rows; design indexes
- Work with Kafka consumers and handle retries idempotently

Must have
- Strong fundamentals in DSA, DBMS, OS
- One backend project you can talk about in depth

Nice to have
- Docker, Redis, any exposure to payments`
