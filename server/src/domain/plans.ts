/** Ported from src/data/plans.ts. Server-side source of truth for entitlements (D9). Keep in sync with the frontend copy. */

export type Tier = 'Free' | 'Pro' | 'Placement Pass'

export interface Entitlements {
  interviewsPerMonth: number
  maxMinutes: number
  video: boolean
  resumeDefense: boolean
  /** 'basic' = overall score + feedback on 3 answers; 'full' = all dimensions, every answer, speech stats */
  report: 'basic' | 'full'
  learningPlan: boolean
  reassessment: boolean
  resumeAnalysesPerMonth: number | 'unlimited'
  jdMatchesPerMonth: number | 'unlimited'
  resumeVersions: number | 'unlimited'
  recordingRetentionMaxDays: number | 'until deleted'
}

export const entitlements: Record<Tier, Entitlements> = {
  Free: {
    interviewsPerMonth: 3, maxMinutes: 20, video: false, resumeDefense: false, report: 'basic',
    learningPlan: false, reassessment: false, resumeAnalysesPerMonth: 1, jdMatchesPerMonth: 1, resumeVersions: 2,
    recordingRetentionMaxDays: 7,
  },
  Pro: {
    interviewsPerMonth: 40, maxMinutes: 45, video: true, resumeDefense: true, report: 'full',
    learningPlan: true, reassessment: true, resumeAnalysesPerMonth: 'unlimited', jdMatchesPerMonth: 'unlimited', resumeVersions: 'unlimited',
    recordingRetentionMaxDays: 'until deleted',
  },
  'Placement Pass': {
    interviewsPerMonth: 40, maxMinutes: 45, video: true, resumeDefense: true, report: 'full',
    learningPlan: true, reassessment: true, resumeAnalysesPerMonth: 'unlimited', jdMatchesPerMonth: 'unlimited', resumeVersions: 'unlimited',
    recordingRetentionMaxDays: 'until deleted',
  },
}

export const prices = {
  proMonthly: 399,
  proYearly: 2999,
  placementPass: 1199,
  placementPassMonths: 4,
  packs: [
    { id: 'pack-5', interviews: 5, price: 149 },
    { id: 'pack-15', interviews: 15, price: 349 },
  ],
}

/** Rules quoted in Pricing FAQ, setup, history and billing. */
export const rules = {
  shortSessionMinutes: 5, // sessions ended before this many minutes don't use an interview
  packsExpire: false,
  packInterviewsUse: 'Pro limits (up to 45 minutes, full report)',
  reassessmentsUseCredit: false,
  reassessmentMinutes: 8,
  reassessmentQuestions: 3,
}

/** Privacy and data-handling wording. Quote these strings; don't paraphrase them per page. */
export const policy = {
  recordingDefault: 'off' as const,
  recordingDefaultText: 'Recording is off unless you turn it on for a session. Without it we keep only the transcript.',
  retentionDefaultDays: 30,
  retentionOptions: [7, 30, 90, 'until deleted'] as const,
  deletionText: 'Deleted items are removed from our servers within 24 hours and from backups within 30 days.',
  accountDeletionGraceDays: 14,
  trainingText: 'Your answers and recordings are not used to train models. You can separately allow anonymised transcripts to be used to improve question quality; this is off by default.',
}

export const formatINR = (n: number) => '₹' + n.toLocaleString('en-IN')

export const tiers: Tier[] = ['Free', 'Pro', 'Placement Pass']
export const isUnlimited = (v: number | 'unlimited'): v is 'unlimited' => v === 'unlimited'
