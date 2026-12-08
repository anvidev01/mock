/**
 * Mock data for the candidate's account area: settings, notifications,
 * bookmarks, recordings and billing. Plan and usage numbers come from
 * src/data/user.ts; this file only adds what those screens need on top.
 */
import { plan, readiness, user } from '@/data/user'
import { questions as reportQuestions, report } from '@/data/report'
import { claims as defenseClaims } from '@/data/defense'
import { activity, reassessment } from '@/data/learn'
import { rules } from '@/data/plans'

/* ------------------------------------------------------------------ settings nav */

export type SettingsSection = 'profile' | 'account' | 'interview' | 'notifications' | 'privacy' | 'recordings' | 'billing'
export const settingsSections: { id: SettingsSection; label: string; hint: string }[] = [
  { id: 'profile', label: 'Profile', hint: 'Name, college, target role' },
  { id: 'account', label: 'Account & sign-in', hint: 'Email, password, devices' },
  { id: 'interview', label: 'Interview preferences', hint: 'Voice, pace, difficulty' },
  { id: 'notifications', label: 'Notifications', hint: 'Email and push' },
  { id: 'privacy', label: 'Privacy & data', hint: 'Consent, export, deletion' },
  { id: 'recordings', label: 'Recordings', hint: 'Audio and video you kept' },
  { id: 'billing', label: 'Plan & billing', hint: 'Usage, invoices' },
]

/* ------------------------------------------------------------------ profile */

export const profileDefaults = {
  name: user.name,
  college: 'MIT World Peace University, Pune',
  degree: 'B.Tech, Computer Science & Engineering',
  graduation: user.graduation,
  cgpa: '8.21',
  targetRole: user.targetRole,
  experience: 'internship',
  location: user.location,
  openToRelocate: true,
  linkedin: 'linkedin.com/in/ananya-kulkarni-cse',
  github: 'github.com/ananyak-dev',
}

export const targetRoles = [
  'Backend Engineer (SDE-1)', 'Full-stack Engineer (SDE-1)', 'Software Engineer (generalist)',
  'Data Engineer (fresher)', 'SDET / QA Automation',
]

/* ------------------------------------------------------------------ account */

export const sessions = [
  { id: 'd1', device: 'Chrome 131 on macOS', where: 'Pune, MH', ip: '49.36.xx.xx', last: 'Active now', current: true },
  { id: 'd2', device: 'Chrome 131 on Windows 11', where: 'Pune, MH · college lab', ip: '103.21.xx.xx', last: '4 Dec, 3:12 pm', current: false },
  { id: 'd3', device: 'Safari on iPhone', where: 'Nashik, MH', ip: '157.48.xx.xx', last: '28 Nov, 9:40 pm', current: false },
]

export const signInMethods = {
  google: { connected: true, email: 'ananya.kulkarni.cse@gmail.com', since: user.joined },
  passwordSet: true,
  passwordChanged: '2 Sep 2026',
}

/* ------------------------------------------------------------------ interview prefs */

export const voices = [
  { id: 'meera', name: 'Meera', note: 'Indian English, measured. Default for technical rounds.', sample: 'Walk me through how a request reaches your Express handler in QuickBite.' },
  { id: 'arjun', name: 'Arjun', note: 'Indian English, quicker, interrupts more often.', sample: 'Okay, but what happens if two orders grab the same pickup slot?' },
  { id: 'claire', name: 'Claire', note: 'Neutral international accent, slower.', sample: 'Tell me about a time you disagreed with a teammate on a design.' },
]

/* ------------------------------------------------------------------ notifications */

export type NotifPrefKey = 'report' | 'tasks' | 'reassess' | 'weekly' | 'usage' | 'product'
export const notifPrefs: { key: NotifPrefKey; label: string; description: string; email: boolean; push: boolean }[] = [
  { key: 'report', label: 'Report ready', description: 'Usually 2 to 4 minutes after an interview ends.', email: true, push: true },
  { key: 'tasks', label: 'Learning tasks due', description: 'One digest on Monday morning, not one per task.', email: true, push: false },
  { key: 'reassess', label: 'Reassessment ready', description: 'When you finish the tasks for a topic and a short check is unlocked.', email: true, push: true },
  { key: 'weekly', label: 'Weekly summary', description: 'Sunday evening: interviews done, score changes, what is next.', email: true, push: false },
  { key: 'usage', label: 'Plan usage', description: 'When you have one interview left or credits are about to reset.', email: false, push: true },
  { key: 'product', label: 'Product news', description: 'New interview types and features. At most twice a month.', email: false, push: false },
]

/* ------------------------------------------------------------------ privacy */

export const consents = [
  { key: 'resume', label: 'Process my resume', description: 'Parse your resume to build Resume Defense questions and the ATS check. Required for those features.', on: true, date: '14 Aug 2026' },
  { key: 'recording', label: 'Store interview recordings', description: 'Keep audio (and video, if you turn the camera on) so you can replay answers. Transcripts are kept either way.', on: true, date: '21 Aug 2026' },
  { key: 'improve', label: 'Use anonymised transcripts to improve question quality', description: 'Names, colleges, companies and numbers are stripped before a reviewer sees anything. Off unless you turn it on.', on: false, date: null as string | null },
]

export const dataInventory = [
  { key: 'resumes', label: 'Resumes', detail: '4 versions, 1 active (v4 · Backend, Dec)', size: '1.8 MB' },
  { key: 'recordings', label: 'Recordings', detail: '4 recordings, audio and video', size: '370 MB' },
  { key: 'transcripts', label: 'Transcripts', detail: '11 interviews, 142 answers', size: '2.3 MB' },
  { key: 'jds', label: 'Job descriptions', detail: '3 pasted, 1 uploaded PDF', size: '0.4 MB' },
]

/* ------------------------------------------------------------------ recordings */

export type Retention = '7' | '30' | '90' | 'keep'
export const recordingStorage = { usedMb: 412, limitMb: 1024 }
export const recordings = [
  { id: 'r-1107', session: 's-1107', title: 'Backend SDE-1 · Technical', date: '6 Dec 2026', duration: '32:14', kind: 'Audio + video', sizeMb: 148, ageDays: 1, retention: '30' as Retention },
  { id: 'r-1102', session: 's-1102', title: 'Resume Defense · QuickBite', date: '3 Dec 2026', duration: '24:02', kind: 'Audio + video', sizeMb: 117, ageDays: 4, retention: '30' as Retention },
  { id: 'r-1094', session: 's-1094', title: 'DBMS fundamentals', date: '29 Nov 2026', duration: '20:31', kind: 'Audio', sizeMb: 19, ageDays: 8, retention: '30' as Retention },
  { id: 'r-1088', session: 's-1088', title: 'HR round · campus drive', date: '25 Nov 2026', duration: '18:09', kind: 'Audio + video', sizeMb: 86, ageDays: 12, retention: 'keep' as Retention },
]

/* ------------------------------------------------------------------ billing */

export const usage = [
  { label: 'Mock interviews', used: plan.interviewsUsed, limit: plan.interviewsLimit, note: '' },
  { label: 'Resume analyses', used: 1, limit: 1, note: '' },
  { label: 'JD match reports', used: 1, limit: 2, note: '' },
  { label: 'Pack credits', used: 0, limit: plan.packCredits, note: '5-pack bought 2 Nov, all used' },
]

export type PlanOption = { id: string; name: string; price: number; per: string; sub?: string; lines: string[] }
export const planOptions: PlanOption[] = [
  {
    id: 'pro-month', name: 'Pro, monthly', price: 399, per: '/month',
    lines: ['30 interviews a month', 'Unlimited resume and JD analyses', 'Video recording and replay', 'Full learning plan with reassessments'],
  },
  {
    id: 'pro-year', name: 'Pro, yearly', price: 2999, per: '/year', sub: '₹250 a month, 37% less than monthly',
    lines: ['Everything in Pro monthly', 'Billed once, GST invoice for the full year'],
  },
  {
    id: 'pass', name: 'Placement Pass', price: 1199, per: ' for 4 months', sub: 'One payment, no renewal',
    lines: ['Pro for the full placement season', 'Company-specific question sets', 'Ends 7 Apr 2027 if bought today'],
  },
]
export const packs: PlanOption[] = [
  { id: 'pack-5', name: '5-interview pack', price: 149, per: '', sub: '₹29.80 per interview', lines: ['Valid 90 days', 'Used after monthly free interviews'] },
  { id: 'pack-15', name: '15-interview pack', price: 349, per: '', sub: '₹23.27 per interview', lines: ['Valid 180 days', 'Used after monthly free interviews'] },
]

export const billingHistory = [
  { id: 'INV-2026-11-04817', item: '5-interview pack', amount: 149, gst: 22.73, date: '2 Nov 2026', status: 'Paid', method: 'UPI · ananya@okaxis' },
]

export const entitlements = [
  { label: 'Technical, subject, HR and behavioural interviews', state: 'included' },
  { label: 'Resume Defense', state: 'included' },
  { label: 'Report with answer-level feedback', state: 'included' },
  { label: 'Learning plan (top 3 gaps)', state: 'limited' },
  { label: 'Video recording', state: 'included' },
  { label: 'Reassessments', state: 'limited' },
  { label: 'Company-specific question sets', state: 'pro' },
  { label: 'Interviews longer than 30 minutes', state: 'pro' },
] as const

/* ------------------------------------------------------------------ notifications */

export type NotifType = 'report' | 'reassess' | 'tasks' | 'resume' | 'usage' | 'weekly'
export const notifTypeLabel: Record<NotifType, string> = {
  report: 'Report', reassess: 'Reassessment', tasks: 'Learning', resume: 'Resume', usage: 'Plan', weekly: 'Summary',
}
export const notifications: { id: string; type: NotifType; day: string; time: string; title: string; body: string; href: string; cta: string; unread: boolean }[] = [
  { id: 'n1', type: 'report', day: 'Yesterday', time: '8:51 pm', unread: true,
    title: 'Your report for Backend SDE-1 · Technical is ready',
    body: `Scored ${report.score}. Strongest on REST design; the answer on database indexing lost the most points.`,
    href: '/app/interviews/s-1107/report', cta: 'Open report' },
  { id: 'n2', type: 'reassess', day: 'Today', time: '8:15 am', unread: true,
    title: 'DBMS indexing: reassessment unlocked',
    body: `You finished the indexing tasks. A ${rules.reassessmentMinutes}-minute check with ${rules.reassessmentQuestions} questions will update your score (currently ${reassessment.lastScore}). It does not use an interview.`,
    href: '/app/learn/dbms-indexing', cta: 'Start check' },
  { id: 'n3', type: 'usage', day: 'Yesterday', time: '7:48 pm', unread: true,
    title: `Your Placement Pass ends on ${plan.endsOn}`,
    body: `${plan.interviewsLimit - plan.interviewsUsed} interviews left until then. After that the account moves to Free unless you renew.`,
    href: '/app/settings/billing', cta: 'See plans' },
  { id: 'n4', type: 'tasks', day: 'Yesterday', time: '9:00 am', unread: false,
    title: '4 learning tasks due this week',
    body: 'B+ tree lookups, covering indexes, process vs thread, and one LRU cache coding task.',
    href: '/app/learn', cta: 'View plan' },
  { id: 'n5', type: 'resume', day: '3 Dec', time: '6:21 pm', unread: false,
    title: 'Resume v4 parsed: ATS score 78',
    body: 'Found 2 projects and 1 internship. Skills are a plain list, which ATS parsers read reliably.',
    href: '/app/resume', cta: 'Review resume' },
  { id: 'n6', type: 'report', day: '3 Dec', time: '5:58 pm', unread: false,
    title: 'Resume Defense report ready: QuickBite',
    body: `${defenseClaims.filter(c => c.status === 'demonstrated').length} of ${defenseClaims.length} claims demonstrated. The "18 to 7 minutes" wait-time claim was only partly backed by how you measured it.`,
    href: '/app/defense', cta: 'Open report' },
  { id: 'n7', type: 'weekly', day: '30 Nov', time: '7:00 pm', unread: false,
    title: `Week of 23 Nov: readiness ${readiness.values[4]} → ${readiness.values[5]}`,
    body: `${activity.sessions[4]} interviews, ${activity.minutes[4]} minutes. DBMS moved most. Operating Systems slipped by 1.`,
    href: '/app/progress', cta: 'See progress' },
  { id: 'n8', type: 'tasks', day: '30 Nov', time: '9:00 am', unread: false,
    title: '2 learning tasks overdue',
    body: 'Normalisation up to 3NF and the deadlock conditions reading. Both take under 20 minutes.',
    href: '/app/learn', cta: 'View plan' },
]

/* ------------------------------------------------------------------ bookmarks */

export type BookmarkType = 'question' | 'moment' | 'article' | 'resource'
export const bookmarkTypeLabel: Record<BookmarkType, string> = {
  question: 'Questions', moment: 'Report moments', article: 'Articles', resource: 'Resources',
}
const rq4 = reportQuestions.find(q => q.n === 4)!
export const bookmarks: { id: string; type: BookmarkType; title: string; meta: string; quote?: string; href: string; saved: string; note: string; tags: string[] }[] = [
  { id: 'b1', type: 'moment', title: rq4.question,
    meta: `${report.title} · Q${rq4.n} at ${rq4.at}`, quote: `"${rq4.answer.split('. ')[0]}…"`,
    href: `/app/interviews/${report.id}/report#q${rq4.n}`, saved: '6 Dec', tags: ['DBMS', 'Indexing'],
    note: 'Wrong. Leftmost prefix rule. Redo this answer after the B+ tree task.' },
  { id: 'b2', type: 'moment', title: 'How did you measure the 18 → 7 minute pickup wait?',
    meta: 'Resume Defense · QuickBite · Q3 at 06:10', quote: '"We, uh, asked the canteen staff roughly how long people were waiting before and after."',
    href: '/app/defense', saved: '3 Dec', tags: ['Project', 'Metrics'],
    note: 'Pull the order timestamps from the Postgres dump and give a real median.' },
  { id: 'b3', type: 'question', title: 'Design a rate limiter for an order-creation API (token bucket vs sliding window)',
    meta: 'Backend & APIs · Medium · asked at 3 product companies', href: '/app/practice', saved: '2 Dec', tags: ['Backend', 'Redis'],
    note: '' },
  { id: 'b4', type: 'question', title: 'Difference between a process and a thread; what is shared?',
    meta: 'Operating Systems · Easy', href: '/app/practice', saved: '28 Nov', tags: ['OS'],
    note: 'I keep forgetting that threads share the heap but not the stack.' },
  { id: 'b5', type: 'question', title: 'LRU cache with O(1) get and put',
    meta: 'DSA · Medium · coding', href: '/app/practice/code/lru-cache', saved: '27 Nov', tags: ['DSA', 'HashMap'],
    note: '' },
  { id: 'b6', type: 'article', title: 'How B+ trees make range queries cheap',
    meta: 'Library · 11 min read · DBMS', href: '/app/library/b-plus-trees', saved: '29 Nov', tags: ['DBMS'],
    note: 'Section on fan-out is the bit I needed.' },
  { id: 'b7', type: 'article', title: 'Answering "tell me about yourself" for a fresher backend role',
    meta: 'Library · 6 min read · HR', href: '/app/library/tell-me-about-yourself', saved: '24 Nov', tags: ['HR'],
    note: '' },
  { id: 'b8', type: 'resource', title: 'Use The Index, Luke: chapter 2, the where clause',
    meta: 'External reading · from your DBMS plan', href: '/app/learn/dbms-indexing', saved: '30 Nov', tags: ['DBMS', 'Indexing'],
    note: 'Assigned in learning plan. Read before Thursday.' },
  { id: 'b9', type: 'resource', title: 'MIT 6.033 lecture notes: deadlock',
    meta: 'External reading · from your OS plan', href: '/app/learn/os-deadlocks', saved: '21 Nov', tags: ['OS'],
    note: '' },
]
