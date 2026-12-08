/** Typed fetch client for the Mocklingo API (`/api/v1`, proxied by Vite in dev). */

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api/v1'

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: body !== undefined && !isForm ? { 'content-type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network_error', 'Cannot reach the Mocklingo server. Is the API running?')
  }
  if (res.status === 204) return undefined as T
  const text = await res.text()
  let data: unknown = undefined
  try { data = text ? JSON.parse(text) : undefined } catch { /* non-JSON */ }
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string } } | undefined)?.error
    const fallback = res.status >= 500 && res.status !== 501 && res.status !== 503 ? 'The server had a problem. Try again.' : `Request failed (${res.status})`
    throw new ApiError(res.status, err?.code ?? 'http_' + res.status, err?.message ?? fallback)
  }
  return data as T
}

export const api = {
  get: <T>(p: string) => request<T>('GET', p),
  post: <T>(p: string, body?: unknown) => request<T>('POST', p, body ?? {}),
  patch: <T>(p: string, body: unknown) => request<T>('PATCH', p, body),
  del: <T = void>(p: string, body?: unknown) => request<T>('DELETE', p, body),
  upload: <T>(p: string, form: FormData) => request<T>('POST', p, form),
  url: (p: string) => BASE + p,
}

/** Human message for an error, with specific wording for plan limits and AI availability. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 402) return `Plan limit reached: ${e.message}`
    if (e.code === 'ai_not_configured') return 'The AI interviewer is not configured on the server (missing provider key). Ask the admin to set LLM_API_KEY, or use Ollama locally.'
    if (e.code === 'ai_unreachable') return 'The AI provider could not be reached. Try again in a minute.'
    if (e.status === 501) return "Payments aren't enabled yet."
    return e.message
  }
  return e instanceof Error ? e.message : 'Something went wrong.'
}

/* ------------------------------------------------------------------ Types */

export type Role = 'user' | 'admin'
export interface User { id: string; email: string; role: Role }
export interface Preferences {
  recordingDefault: 'off' | 'on'
  retentionDays: 7 | 30 | 90 | 'until deleted'
  allowAnonymisedTranscripts: boolean
  voiceFirst: boolean
  emailNotifications: boolean
}
export type ExperienceLevel = 'student' | 'fresher' | '0-1' | '1-3' | '3+'
export interface Profile {
  userId: string
  fullName: string | null
  targetRole: string | null
  graduationYear: number | null
  experienceLevel: ExperienceLevel | null
  preferences: Preferences
}

export interface ParsedResume {
  contact: { name: string | null; email: string | null; phone: string | null; linkedin: string | null; github: string | null; links: string[] }
  sections: Record<string, string[]>
  sectionOrder: string[]
  skills: string[]
  projects: { title: string; bullets: string[]; skills: string[] }[]
  bullets: string[]
  quantifiedBullets: string[]
  wordCount: number
}
export interface AtsCheck { id: string; category: 'contact' | 'structure' | 'content' | 'keywords'; label: string; passed: boolean; weight: number; detail: string; earned?: number }
export interface AtsResult {
  score: number
  breakdown: Record<AtsCheck['category'], { score: number; max: number }>
  checks: AtsCheck[]
  keywordCoverage: { role: string; percent: number; matched: string[]; missing: string[] }
}
export interface ResumeSummary { id: string; name: string; version: number; isActive: boolean; originalFilename: string; mimeType: string; sizeBytes: number; createdAt: string }
export interface Resume extends ResumeSummary { text: string; parsed: ParsedResume; ats: AtsResult }

export interface ParsedJD { role: string | null; experience: { min: number; max: number | null; text: string } | null; required: string[]; preferred: string[] }
export interface JDSummary { id: string; title: string | null; parsed: ParsedJD; createdAt: string }
export interface JD extends JDSummary { text: string }
export interface MatchItem { skill: string; importance: 'required' | 'preferred'; status: 'matched' | 'partial' | 'missing'; evidence: string[]; via?: string }
export interface JDMatch { id: string; jdId: string; resumeId: string; matchPercent: number; result: { matchPercent: number; items: MatchItem[]; summary: { matched: number; partial: number; missing: number } }; createdAt: string }

export const INTERVIEW_TYPES = ['Technical', 'Resume Defense', 'Subject', 'DSA', 'System design', 'HR', 'Behavioural'] as const
export type InterviewType = (typeof INTERVIEW_TYPES)[number]
export type InterviewStatus = 'created' | 'in_progress' | 'paused' | 'completed' | 'abandoned'
export interface Interview {
  id: string; type: InterviewType; difficulty: 'easy' | 'medium' | 'hard'; durationMinutes: number; mode: 'voice' | 'text' | 'video'
  status: InterviewStatus; activeSeconds: number; maxQuestions: number; focusAreas: string[]; isReassessment: boolean; createdAt: string; endedAt: string | null
}
export interface Turn { id: string; idx: number; question: string; kind: string; reason: string | null; topic: string | null; answer: string | null; askedAt: string; answeredAt: string | null }
export interface InterviewState { interview: Interview; turns: Turn[]; currentQuestion: Turn | null; reportId: string | null; done?: boolean }
export interface InterviewListItem {
  id: string; type: InterviewType; difficulty: string; durationMinutes: number; mode: string; status: InterviewStatus; isReassessment: boolean
  activeSeconds: number; countsTowardUsage: boolean; createdAt: string; endedAt: string | null; reportId: string | null; overall: number | null
}

export interface VerifiedClaim { turnId: string; quote: string; comment: string }
export interface DimensionResult { key: string; name: string; weight: number; score: number | null; assessed: boolean; claims: VerifiedClaim[]; droppedClaims: number }
export interface MissingConcept { turnId?: string; subject: string; competency: string; subtopic: string; severity: 'low' | 'medium' | 'high' }
export interface AnswerFeedback { turnId: string; feedback: string }
export interface Report {
  id: string; interviewId: string; type: InterviewType; overall: number; summary: string; createdAt: string; level: 'basic' | 'full'
  answerFeedback: AnswerFeedback[]; dimensions?: DimensionResult[]; missingConcepts?: MissingConcept[]; droppedClaims?: number; model?: string
}
export interface Gap { id: string; reportId: string; subject: string; competency: string; subtopic: string; severity: 'low' | 'medium' | 'high'; status: 'open' | 'closed'; createdAt: string }
export interface LearningTask { id: string; gapId: string; title: string; kind: 'study' | 'practice'; status: 'todo' | 'done'; createdAt: string }

export interface Progress {
  overall: { reportId: string; type: string; date: string; score: number }[]
  competencies: Record<string, { name: string; points: { reportId: string; type: string; date: string; score: number }[]; latest: number | null; average: number | null }>
  /** True on plans with the basic report: the server sends no per-dimension data. */
  dimensionsLocked: boolean
}
export interface Limit { used: number; limit: number | 'unlimited' }
export interface Usage {
  tier: 'Free' | 'Pro' | 'Placement Pass'; periodStart: string
  interviews: Limit; resumeAnalyses: Limit; jdMatches: Limit; resumeVersions: Limit
  entitlements: Record<string, unknown>
  rules: { shortSessionMinutes: number; reassessmentsUseCredit: boolean }
}
export interface BankQuestion { id: string; text: string; type: string; subject: string; competency: string; topic: string; difficulty: string; status: 'draft' | 'in_review' | 'approved' | 'retired'; source: string; updatedAt: string }

export const fmtLimit = (n: number | 'unlimited') => String(n)
export const fmtDate = (s: string) => new Date(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
export const fmtMins = (secs: number) => secs <= 0 ? '0 min' : secs < 60 ? 'under 1 min' : `${Math.round(secs / 60)} min`

/* ------------------------------------------------- Resume Defense (defense agent) */
export type ClaimStatus = 'demonstrated' | 'partial' | 'insufficient' | 'unassessed'
export interface DefenseClaim {
  id: string; section: 'project' | 'experience'; project: string; text: string; status: ClaimStatus; angles: string[]
  evidenceQuote: string | null; evidenceTurnId: string | null; lastAssessedAt: string | null
}
export interface DefenseClaims {
  resume: { id: string; name: string; version: number } | null
  claims: DefenseClaim[]; summary: Record<ClaimStatus, number>; angles: string[]
}

/* ------------------------------------------------- Admin console (defense agent) */
export interface AdminOverview {
  users: number; signups7d: number; interviews: number; reports: number; aiCalls30d: number; aiFailures30d: number; reviewQueue: number
  interviewsPerDay: { day: string; count: number }[]
}
export interface AdminUserRow { id: string; email: string; role: Role; createdAt: string; fullName: string | null; tier: string; interviews: number; lastInterviewAt: string | null }
export interface AdminUserDetail {
  user: { id: string; email: string; role: Role; createdAt: string; deletionRequestedAt: string | null; fullName?: string | null; targetRole?: string | null; graduationYear?: number | null; experienceLevel?: string | null; tier: string }
  usage: { interviews: Limit; resumeAnalyses: Limit; jdMatches: Limit; resumes: number }
  interviewsByStatus: Record<string, number>
  reports: { count: number; averageOverall: number | null }
  ai: { calls: number; estCostUsd: number }
}
export interface QuestionReview { id: string; fromStatus: string; toStatus: string; comment: string; createdAt: string; adminEmail: string | null }
export interface AdminRubrics { dimensions: { key: string; name: string }[]; types: { type: string; weights: Record<string, number> }[] }
export interface AdminArticle { id: string; slug: string; title: string; subject: string; summary: string; minutes: number; reviewedOn: string; reviewer: string; createdAt: string }
export interface UsageStats { calls: number; errors: number; errorRate: number; inputTokens: number; outputTokens: number; estCostUsd: number; avgCostPerCallUsd: number; p50LatencyMs: number; p95LatencyMs: number }
export interface AdminAiUsage {
  since: string; days: number; totals: UsageStats
  byTask: (UsageStats & { task: string; models: string[] })[]
  byDay: { day: string; calls: number; errors: number; inputTokens: number; outputTokens: number; estCostUsd: number }[]
  recent: { task: string; model: string; inputTokens: number; outputTokens: number; estCostUsd: number; latencyMs: number; ok: boolean; createdAt: string }[]
}

/* ------------------------------------------------------------------ Practice, library, notifications, bookmarks */

export type PracticeType = 'Conceptual' | 'Coding' | 'Scenario' | 'Behavioural'
export type PracticeStatus = 'new' | 'attempted' | 'weak'
export interface PracticeQuestion {
  id: string; slug: string | null; title: string; subject: string; difficulty: 'easy' | 'medium' | 'hard'; type: PracticeType
  companies: string[]; tags: string[]; status: PracticeStatus; attempts: number; lastScore: number | null; bookmarkId: string | null; gap: boolean
}
export interface PracticeList { questions: PracticeQuestion[]; subjects: string[]; summary: { total: number; attempted: number; weak: number; inGaps: number } }
export interface PracticeFeedback { score: number; summary: string; strengths: string[]; improvements: string[]; complexity?: string | null }
export interface PracticeAttempt { id: string; questionId: string; answer: string; language: string | null; score: number | null; feedback: PracticeFeedback | null; model: string | null; createdAt: string }
export interface SampleCase { name: string; ops: string[]; args: number[][]; expected: (number | null)[] }
export interface CodeProblem {
  kind: 'code' | 'sql'; statement: string[]; examples: { input: string; output: string; explain?: string }[]; constraints: string[]; hints: string[]
  starter: Record<string, string>; samples?: SampleCase[]; className?: string; query?: string; before?: string
}
export interface PracticeQuestionDetail extends PracticeQuestion {
  text: string; competency: string; topic: string; outline: string[]; problem: CodeProblem | null; attemptHistory: PracticeAttempt[]
}

export interface ArticleSummary { id: string; slug: string; title: string; subject: string; summary: string; minutes: number; reviewedOn: string; reviewer: string }
export interface LibraryRef { id: string; title: string; subject: string; kind: string; source: string; url: string; note: string; free: boolean }
export interface LibraryList { articles: ArticleSummary[]; subjects: string[]; references: LibraryRef[] }
export interface ArticleDetail extends ArticleSummary {
  body: string; related: { id: string; slug: string; title: string; difficulty: string; practiceType: PracticeType }[]
  references: LibraryRef[]; helpfulCount: number; myFeedback: boolean | null; bookmarkId: string | null
}

export interface AppNotification { id: string; type: 'report_ready' | 'learning_tasks' | 'resume_parsed' | string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string }

export type BookmarkKind = 'question' | 'article' | 'turn'
export interface BookmarkItem {
  id: string; kind: BookmarkKind; targetId: string; note: string | null; createdAt: string
  target: { title: string; subtitle: string | null; link: string | null; excerpt?: string | null }
}

/** Creates a bookmark (returns its id) or deletes the given one (returns null). */
export async function toggleBookmark(kind: BookmarkKind, targetId: string, bookmarkId: string | null, note?: string): Promise<string | null> {
  if (bookmarkId) { await api.del(`/bookmarks/${bookmarkId}`); return null }
  const r = await api.post<{ bookmark: { id: string } }>('/bookmarks', { kind, targetId, ...(note ? { note } : {}) })
  return r.bookmark.id
}

/** Fired after notifications change so the top-bar dot refreshes. */
export const NOTIFICATIONS_CHANGED = 'mocklingo:notifications-changed'

/* ------------------------------------------------------------------ Auth extras (password reset, verification, OAuth) */

export interface AuthProviders { google: boolean; password: boolean }

export const authApi = {
  providers: () => api.get<AuthProviders>('/auth/providers'),
  forgot: (email: string) => api.post<{ ok: true; message: string }>('/auth/forgot', { email }),
  reset: (token: string, password: string) => api.post<{ ok: true }>('/auth/reset', { token, password }),
  verify: (token: string) => api.get<{ ok: true }>(`/auth/verify?token=${encodeURIComponent(token)}`),
  resendVerification: () => api.post<{ ok: true; alreadyVerified?: boolean }>('/auth/verify/resend', {}),
  revokeAllSessions: () => api.post<{ revoked: number }>('/auth/sessions/revoke-all', {}),
  /** Full-page navigation target that starts Google sign-in (server redirects to Google). */
  googleStartUrl: (next?: string) => api.url(`/auth/google/start${next ? `?next=${encodeURIComponent(next)}` : ''}`),
}

/** URL slug for a learning topic (gap subtopic). Mirrors topicSlug in server/src/modules/report/routes.ts. */
export const topicSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
export interface TopicGap extends Gap { turnId: string | null; question: string | null; interviewId: string | null; reportType: string | null; reportDate: string | null }
export interface LearningTopic {
  topic: { slug: string; subtopic: string; subject: string; competency: string; severity: Gap['severity']; status: 'open' | 'closed' }
  gaps: TopicGap[]
  tasks: LearningTask[] | null
  tasksLocked: boolean
  reassessment: boolean
}
