import { and, count, desc, eq, gte, isNull, or, gt } from 'drizzle-orm'
import type { Db } from '../db/client.js'
import { interviews, resumes, subscriptions, usageEvents } from '../db/schema.js'
import { entitlements, isUnlimited, rules, type Entitlements, type Tier } from '../domain/plans.js'
import { planLimit } from './errors.js'

export function monthStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
}

export async function getTier(db: Db, userId: string): Promise<Tier> {
  const [sub] = await db.select().from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active'),
      or(isNull(subscriptions.currentPeriodEnd), gt(subscriptions.currentPeriodEnd, new Date()))))
    .orderBy(desc(subscriptions.createdAt)).limit(1)
  return (sub?.tier as Tier) ?? 'Free'
}

export async function getEntitlements(db: Db, userId: string): Promise<{ tier: Tier; ent: Entitlements }> {
  const tier = await getTier(db, userId)
  return { tier, ent: entitlements[tier] }
}

/**
 * Interviews this month that use a credit: not reassessments (rules.reassessmentsUseCredit=false),
 * and not sessions that ended before rules.shortSessionMinutes.
 */
export async function interviewsUsed(db: Db, userId: string) {
  const [r] = await db.select({ n: count() }).from(interviews).where(and(
    eq(interviews.userId, userId), gte(interviews.createdAt, monthStart()),
    eq(interviews.countsTowardUsage, true),
    rules.reassessmentsUseCredit ? undefined : eq(interviews.isReassessment, false),
  ))
  return r.n
}

export async function usageCount(db: Db, userId: string, kind: 'resume_analysis' | 'jd_match') {
  const [r] = await db.select({ n: count() }).from(usageEvents)
    .where(and(eq(usageEvents.userId, userId), eq(usageEvents.kind, kind), gte(usageEvents.createdAt, monthStart())))
  return r.n
}

export async function resumeCount(db: Db, userId: string) {
  const [r] = await db.select({ n: count() }).from(resumes).where(eq(resumes.userId, userId))
  return r.n
}

export function assertWithin(limit: number | 'unlimited', used: number, what: string, tier: Tier) {
  if (!isUnlimited(limit) && used >= limit) throw planLimit(`${tier} plan allows ${limit} ${what} per month. Upgrade to continue.`)
}
