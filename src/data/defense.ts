/**
 * Resume Defense mock data. Claims are the exact bullet text from
 * resume.projects / resume.internship in src/data/user.ts (active version v4).
 */
import type { Evidence } from '@/components/ui/primitives'
import { resume } from '@/data/user'

export const angles = [
  { id: 'architecture', label: 'Architecture' },
  { id: 'contribution', label: 'Personal contribution' },
  { id: 'choices', label: 'Tech choices' },
  { id: 'implementation', label: 'Implementation' },
  { id: 'decisions', label: 'Decisions' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'tradeoffs', label: 'Trade-offs' },
  { id: 'limitations', label: 'Limitations' },
  { id: 'alternatives', label: 'Alternatives' },
] as const
export type Angle = typeof angles[number]['id']
/** covered = answered well, thin = asked but answer was shallow, open = not asked yet */
export type AngleState = 'covered' | 'thin' | 'open'

export interface Claim {
  id: string
  group: string
  text: string
  status: Evidence
  probedWith: { q: string; session: string; date: string }[]
  quote?: { text: string; session: string; at: string }
  missing: string
  angles: Partial<Record<Angle, AngleState>>
}

const qb = resume.projects[0], pt = resume.projects[1], intern = resume.internship

export const claimGroups = [
  { id: 'quickbite', name: qb.name, sub: qb.summary, stack: qb.stack },
  { id: 'papertrail', name: pt.name, sub: pt.summary, stack: pt.stack },
  { id: 'internship', name: `${intern.role}, ${intern.period}`, sub: intern.company, stack: ['Java', 'Spring Boot', 'Postgres', 'Testcontainers'] },
]

export const claims: Claim[] = [
  {
    id: 'c-qb-wait', group: 'quickbite', text: qb.claims[0], status: 'partial',
    probedWith: [
      { q: 'How did you measure pickup wait before and after?', session: 's-1102', date: '3 Dec' },
      { q: 'Was fest week a fair comparison with a normal week?', session: 's-1102', date: '3 Dec' },
    ],
    quote: { text: 'We logged placed-at and picked-up-at for every order, and the median during fest week was about seven minutes.', session: 's-1102', at: '04:12' },
    missing: 'The "after" number is measured; the 18-minute "before" came from a 40-person Google Form. Say that plainly, and say why fest week is or isn’t comparable.',
    angles: { architecture: 'covered', contribution: 'covered', implementation: 'covered', challenges: 'thin', limitations: 'thin', decisions: 'open', tradeoffs: 'open', choices: 'open', alternatives: 'open' },
  },
  {
    id: 'c-qb-fsm', group: 'quickbite', text: qb.claims[1], status: 'demonstrated',
    probedWith: [
      { q: 'What states can an order be in, and which transitions are not allowed?', session: 's-1107', date: '6 Dec' },
      { q: 'Two staff phones tap "Ready" at once. What happens?', session: 's-1102', date: '3 Dec' },
      { q: 'How did you size a five-minute slot?', session: 's-1102', date: '3 Dec' },
    ],
    quote: { text: 'Every transition is one UPDATE with a WHERE on the current status, so if two staff phones tap Ready at the same time, the second update hits zero rows.', session: 's-1107', at: '09:24' },
    missing: 'Slot capacity was only covered briefly. Be ready to explain what happens when a slot overflows because the kitchen is slow.',
    angles: { architecture: 'covered', contribution: 'covered', choices: 'covered', implementation: 'covered', decisions: 'covered', challenges: 'covered', tradeoffs: 'thin', limitations: 'thin', alternatives: 'open' },
  },
  {
    id: 'c-qb-redis', group: 'quickbite', text: qb.claims[2], status: 'insufficient',
    probedWith: [
      { q: 'When the canteen changes a price, how does the cached menu update?', session: 's-1102', date: '3 Dec' },
      { q: 'Two orders for the last samosa arrive in the same millisecond. What happens?', session: 's-1107', date: '6 Dec' },
    ],
    quote: { text: 'We cached the menu in Redis for... I think ten minutes, and when the canteen changed prices it would update after that.', session: 's-1102', at: '11:37' },
    missing: 'No invalidation on price change, and the rate limit is per user so it cannot stop overselling. You also haven’t said why Redis and not an in-process LRU on a single Node server.',
    angles: { choices: 'thin', implementation: 'thin', limitations: 'thin', architecture: 'open', contribution: 'covered', decisions: 'open', challenges: 'open', tradeoffs: 'open', alternatives: 'open' },
  },
  {
    id: 'c-pt-ocr', group: 'papertrail', text: pt.claims[0], status: 'partial',
    probedWith: [
      { q: 'How did the OCR handle handwritten notes?', session: 's-1061', date: '6 Nov' },
    ],
    quote: { text: 'Tesseract was bad on handwritten pages, so we only indexed the printed handouts and the slides.', session: 's-1061', at: '21:05' },
    missing: 'If handwritten pages were skipped, how many of the 2,300 pages were actually indexed? No accuracy figure or sample check was given.',
    angles: { architecture: 'covered', implementation: 'thin', limitations: 'covered', challenges: 'thin', contribution: 'open', choices: 'open', decisions: 'open', tradeoffs: 'open', alternatives: 'open' },
  },
  {
    id: 'c-pt-bm25', group: 'papertrail', text: pt.claims[1], status: 'unassessed',
    probedWith: [],
    missing: 'Not asked yet. Expect: what BM25 rewards, whether you tuned column weights, and how you knew results got better.',
    angles: {},
  },
  {
    id: 'c-in-endpoints', group: 'internship', text: intern.claims[0], status: 'demonstrated',
    probedWith: [
      { q: 'Walk me through one of the six endpoints end to end.', session: 's-1061', date: '6 Nov' },
      { q: 'What happens if the client retries the POST after a timeout?', session: 's-1061', date: '6 Nov' },
    ],
    quote: { text: 'GET /kyc/{userId}/status returns the latest row from kyc_events. We never update rows, we append events, so support can see the full history.', session: 's-1061', at: '14:50' },
    missing: 'Idempotency on the POST was mentioned but not explained. Name the key and where it is stored.',
    angles: { architecture: 'covered', contribution: 'covered', choices: 'covered', implementation: 'covered', decisions: 'covered', tradeoffs: 'thin', challenges: 'open', limitations: 'open', alternatives: 'open' },
  },
  {
    id: 'c-in-coverage', group: 'internship', text: intern.claims[1], status: 'unassessed',
    probedWith: [],
    missing: 'Not asked yet. Expect: which tests you wrote, what coverage tool, and one bug a test caught.',
    angles: {},
  },
]

/** Sample of what the next Resume Defense session will ask, keyed to claims. */
export const nextQuestions: { claim: string; angle: string; q: string }[] = [
  { claim: 'c-qb-redis', angle: 'Implementation', q: 'The canteen changes the price of a vada pav at 12:58. Walk me through what happens before a student sees the new price.' },
  { claim: 'c-qb-redis', angle: 'Alternatives', q: 'QuickBite ran as one Node process on the college server. Why Redis and not an in-memory LRU inside that process?' },
  { claim: 'c-qb-wait', angle: 'Decisions', q: 'How did you get the 18-minute number from before QuickBite existed?' },
  { claim: 'c-pt-bm25', angle: 'Tech choices', q: 'FTS5 gives you BM25 out of the box. Did you change the column weights, and how did you know results got better?' },
  { claim: 'c-pt-ocr', angle: 'Limitations', q: 'Of the 2,300 pages, how many ended up searchable, and how did you check OCR quality?' },
  { claim: 'c-in-coverage', angle: 'Personal contribution', q: 'Coverage went from 52% to 78%. Which tests did you write yourself, and which bug did one of them catch?' },
  { claim: 'c-in-endpoints', angle: 'Trade-offs', q: 'You append KYC events instead of updating rows. What does that cost you on reads?' },
  { claim: 'c-qb-fsm', angle: 'Alternatives', q: 'Would you model the order states differently if the canteen added delivery to hostels?' },
]
