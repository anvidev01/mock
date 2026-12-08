/**
 * Canonical demo data shared across pages. Every page that mentions the
 * signed-in candidate, her resume, scores, plan or usage must read it from
 * here so numbers agree from screen to screen. Page-specific mock data goes in
 * that area's own file in src/data/.
 */

import { sessions } from './interviews'

export const user = {
  firstName: 'Ananya',
  name: 'Ananya Kulkarni',
  email: 'ananya.k@student.example.in',
  college: 'B.Tech CSE, final year',
  graduation: 'June 2027',
  targetRole: 'Backend Engineer (SDE-1)',
  experience: 'Fresher · one 10-week internship',
  location: 'Pune',
  timezone: 'Asia/Kolkata',
  joined: '14 Aug 2026',
}

export type Competency =
  | 'DSA' | 'OOP' | 'DBMS' | 'Operating Systems' | 'Computer Networks'
  | 'Backend & APIs' | 'System Design' | 'Project Ownership' | 'Communication' | 'Behavioural'

/**
 * Current competency scores (0–100) and the SDE-1 benchmark used across the app.
 * `history` is one point per fortnight (oldest first); `delta` is the change over
 * the last 4 weeks, i.e. score minus history[history.length - 3]. Label it "4 wk".
 */
export const competencies: { name: Competency; score: number; benchmark: number; delta: number; history: number[] }[] = [
  { name: 'DSA', score: 58, benchmark: 70, delta: +6, history: [44, 47, 52, 52, 55, 58] },
  { name: 'OOP', score: 72, benchmark: 70, delta: +3, history: [63, 66, 69, 69, 70, 72] },
  { name: 'DBMS', score: 49, benchmark: 65, delta: +11, history: [31, 34, 36, 38, 45, 49] },
  { name: 'Operating Systems', score: 41, benchmark: 60, delta: -2, history: [38, 43, 43, 43, 44, 41] },
  { name: 'Computer Networks', score: 61, benchmark: 60, delta: +4, history: [50, 53, 55, 57, 57, 61] },
  { name: 'Backend & APIs', score: 70, benchmark: 70, delta: +5, history: [58, 61, 63, 65, 65, 70] },
  { name: 'System Design', score: 37, benchmark: 50, delta: +9, history: [22, 25, 28, 31, 37] },
  { name: 'Project Ownership', score: 66, benchmark: 70, delta: +8, history: [52, 55, 58, 58, 61, 66] },
  { name: 'Communication', score: 74, benchmark: 65, delta: +2, history: [66, 68, 70, 72, 72, 74] },
  { name: 'Behavioural', score: 69, benchmark: 65, delta: +7, history: [55, 58, 60, 62, 62, 69] },
]

/** Overall readiness for the target role, weekly. Last value is current. */
export const readiness = {
  current: 61,
  target: 72,
  weeks: ['Oct 26', 'Nov 2', 'Nov 9', 'Nov 16', 'Nov 23', 'Nov 30', 'Dec 7'],
  values: [47, 51, 52, 55, 56, 59, 61],
}

export const resume = {
  activeVersion: 'v4 · Backend, Dec',
  fileName: 'Ananya_Kulkarni_Backend_v4.pdf',
  updated: '3 Dec 2026',
  atsScore: 78,
  projects: [
    {
      id: 'quickbite',
      name: 'QuickBite',
      summary: 'Pre-ordering system for the college canteen',
      stack: ['Node.js', 'Express', 'PostgreSQL', 'Redis', 'React'],
      claims: [
        'Cut average pickup wait from ~18 to ~7 minutes during the fest week',
        'Designed the order state machine and slot-based pickup scheduling',
        'Used Redis to cache the menu and rate-limit order creation',
      ],
    },
    {
      id: 'papertrail',
      name: 'PaperTrail',
      summary: 'Full-text search over scanned lecture notes',
      stack: ['Python', 'FastAPI', 'Tesseract OCR', 'SQLite FTS5'],
      claims: [
        'OCR pipeline over 2,300 pages of notes from 4 semesters',
        'Ranked search results with BM25 via SQLite FTS5',
      ],
    },
  ],
  internship: {
    company: 'a Bengaluru fintech startup',
    role: 'Backend Intern',
    period: 'May – Jul 2026',
    claims: [
      'Built 6 REST endpoints for the KYC status service (Spring Boot)',
      'Raised integration test coverage of the service from 52% to 78%',
    ],
  },
}

/**
 * Ananya bought a Placement Pass on 14 Aug 2026 (4 months, ₹1,199). Limits come
 * from src/data/plans.ts. Interviews used this month are the December sessions
 * in src/data/interviews.ts that count: s-1107 and s-1102. s-1109 ran under
 * 5 minutes and s-1110 is a reassessment, so neither counts.
 */
export const plan = {
  tier: 'Placement Pass' as 'Free' | 'Pro' | 'Placement Pass',
  interviewsUsed: 2,
  interviewsLimit: 40,
  resetsOn: '1 Jan 2027',
  purchased: '14 Aug 2026',
  endsOn: '13 Dec 2026',
  daysLeft: 6,
  packCredits: 0,
}

/** Frozen demo clock. Greetings, "today" and relative dates use this, not Date.now(). */
export const now = { date: '7 Dec 2026', weekday: 'Monday', time: '19:10', greeting: 'Good evening' }

const finished = sessions.filter(s => s.status !== 'interrupted')
export const stats = {
  interviewsDone: finished.length,
  minutesPracticed: finished.reduce((a, s) => a + s.minutes, 0),
  questionsAnswered: 142, // interview questions + question-bank attempts
  streakDays: 5,
  lastScore: 63,
}

/** Latest scored sessions, derived from the canonical list in src/data/interviews.ts */
export const recentSessions = sessions.filter(s => s.status === 'scored').slice(0, 4)
  .map(s => ({ id: s.id, title: s.title, date: s.date, duration: s.duration, score: s.score as number, kind: s.typeLabel }))
