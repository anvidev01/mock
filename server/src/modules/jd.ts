import { and, desc, eq } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { jdMatches, jobDescriptions, resumes, usageEvents } from '../db/schema.js'
import { findSkills, skillByName, textMentionsSkill } from '../domain/skills.js'
import { requireUser } from '../lib/auth.js'
import { assertWithin, getEntitlements, usageCount } from '../lib/entitlements.js'
import { notFound } from '../lib/errors.js'
import { idParam, parse } from '../lib/validate.js'

export interface ParsedJD {
  role: string | null
  experience: { min: number; max: number | null; text: string } | null
  required: string[]
  preferred: string[]
}

const ROLE_RE = /\b(?:software|backend|back-end|frontend|front-end|full[ -]?stack|data|ml|machine learning|devops|android|ios|mobile|cloud|qa|test|sde|associate|junior|senior|graduate)?[\w -]{0,30}?\b(?:engineer|developer|analyst|scientist|intern|sde(?:[- ]?\d)?|programmer|architect|consultant)\b[\w ()-]{0,20}/i
const PREFERRED_HEAD = /prefer|nice[- ]to[- ]have|good[- ]to[- ]have|bonus|plus\b|desired|desirable|additional/i
const REQUIRED_HEAD = /require|must|qualification|what you('|')?ll need|you have|you bring|who you are|skills|eligibility|responsibilit|what we('|')?re looking for/i

export function extractJD(text: string): ParsedJD {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  // Role: explicit label first, then the first line that looks like a job title.
  let role: string | null = null
  for (const l of lines) {
    const m = l.match(/^(?:job title|title|role|position|designation)\s*[:\-–]\s*(.+)$/i)
    if (m) { role = m[1].trim(); break }
  }
  if (!role) {
    for (const l of lines.slice(0, 8)) {
      const m = l.match(ROLE_RE)
      if (m && l.length < 80) { role = m[0].trim().replace(/[.,:;]$/, ''); break }
    }
  }

  let experience: ParsedJD['experience'] = null
  const em = text.match(/(\d+)\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*(\d+))?\s*\+?\s*(?:years?|yrs?)/i)
  const upTo = text.match(/(?:up to|upto|max(?:imum)?|less than)\s*(\d+)\s*(?:years?|yrs?)/i)
  if (upTo) experience = { min: 0, max: Number(upTo[1]), text: upTo[0].trim() }
  else if (em) experience = { min: Number(em[1]), max: em[2] ? Number(em[2]) : null, text: em[0].trim() }
  else if (/\bfreshers?\b|\bnew grad|\b0\s*years?|entry[- ]level|graduating/i.test(text)) experience = { min: 0, max: 1, text: 'Entry level / freshers' }

  const required = new Set<string>()
  const preferred = new Set<string>()
  let mode: 'required' | 'preferred' | 'neutral' = 'neutral'
  for (const l of lines) {
    const isHeading = l.length < 60 && (/:$/.test(l) || !/[.]$/.test(l)) && findSkills(l).length === 0
    if (isHeading && PREFERRED_HEAD.test(l)) { mode = 'preferred'; continue }
    if (isHeading && REQUIRED_HEAD.test(l)) { mode = 'required'; continue }
    const found = findSkills(l)
    if (!found.length) continue
    const linePreferred = mode === 'preferred' || /\b(?:preferred|nice to have|good to have|is a plus|a plus|bonus|desirable|optional)\b/i.test(l)
    for (const s of found) (linePreferred ? preferred : required).add(s)
  }
  for (const s of required) preferred.delete(s)
  // Soft skills are not scored as hard requirements.
  const hard = (s: string) => skillByName.get(s)?.category !== 'soft'
  return { role, experience, required: [...required].filter(hard), preferred: [...preferred].filter(hard) }
}

export interface MatchItem { skill: string; importance: 'required' | 'preferred'; status: 'matched' | 'partial' | 'missing'; evidence: string[]; via?: string }
export interface MatchResult { matchPercent: number; items: MatchItem[]; summary: { matched: number; partial: number; missing: number } }

export function matchJD(jd: ParsedJD, resumeText: string, resumeSkills: string[]): MatchResult {
  const lines = resumeText.split('\n').map((l) => l.trim()).filter(Boolean)
  const evidenceFor = (skill: string) => lines.filter((l) => textMentionsSkill(l, skill)).slice(0, 3)
  const have = new Set(resumeSkills)
  const items: MatchItem[] = []
  const all: [string, 'required' | 'preferred'][] = [...jd.required.map((s) => [s, 'required'] as [string, 'required']), ...jd.preferred.map((s) => [s, 'preferred'] as [string, 'preferred'])]
  for (const [skill, importance] of all) {
    if (have.has(skill)) {
      items.push({ skill, importance, status: 'matched', evidence: evidenceFor(skill) })
      continue
    }
    const fam = skillByName.get(skill)?.family
    const related = fam ? resumeSkills.find((s) => s !== skill && skillByName.get(s)?.family === fam) : undefined
    if (related) items.push({ skill, importance, status: 'partial', evidence: evidenceFor(related), via: related })
    else items.push({ skill, importance, status: 'missing', evidence: [] })
  }
  let num = 0, den = 0
  for (const it of items) {
    const w = it.importance === 'required' ? 2 : 1
    den += w
    num += w * (it.status === 'matched' ? 1 : it.status === 'partial' ? 0.5 : 0)
  }
  const count = (s: MatchItem['status']) => items.filter((i) => i.status === s).length
  return { matchPercent: den ? Math.round((num / den) * 100) : 0, items, summary: { matched: count('matched'), partial: count('partial'), missing: count('missing') } }
}

export async function jdRoutes(app: FastifyInstance) {
  const { db } = app.deps

  app.post('/jd', async (req, reply) => {
    const u = requireUser(req)
    const body = parse(z.object({ text: z.string().min(80).max(30000), title: z.string().max(200).optional() }), req.body)
    const parsed = extractJD(body.text)
    const [row] = await db.insert(jobDescriptions).values({ userId: u.id, title: body.title ?? parsed.role, text: body.text, parsed }).returning()
    reply.code(201)
    return { jd: row }
  })

  app.get('/jd', async (req) => {
    const u = requireUser(req)
    const rows = await db.select({ id: jobDescriptions.id, title: jobDescriptions.title, parsed: jobDescriptions.parsed, createdAt: jobDescriptions.createdAt })
      .from(jobDescriptions).where(eq(jobDescriptions.userId, u.id)).orderBy(desc(jobDescriptions.createdAt))
    return { jds: rows }
  })

  app.get('/jd/:id', async (req) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const [row] = await db.select().from(jobDescriptions).where(and(eq(jobDescriptions.id, id), eq(jobDescriptions.userId, u.id)))
    if (!row) throw notFound('Job description')
    const matches = await db.select().from(jdMatches).where(and(eq(jdMatches.jdId, id), eq(jdMatches.userId, u.id))).orderBy(desc(jdMatches.createdAt))
    return { jd: row, matches }
  })

  app.delete('/jd/:id', async (req, reply) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const r = await db.delete(jobDescriptions).where(and(eq(jobDescriptions.id, id), eq(jobDescriptions.userId, u.id))).returning({ id: jobDescriptions.id })
    if (!r.length) throw notFound('Job description')
    reply.code(204)
  })

  app.post('/jd/:id/match', async (req, reply) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const body = parse(z.object({ resumeId: z.uuid() }), req.body)
    const [jd] = await db.select().from(jobDescriptions).where(and(eq(jobDescriptions.id, id), eq(jobDescriptions.userId, u.id)))
    if (!jd) throw notFound('Job description')
    const [resume] = await db.select().from(resumes).where(and(eq(resumes.id, body.resumeId), eq(resumes.userId, u.id)))
    if (!resume) throw notFound('Resume')
    const { tier, ent } = await getEntitlements(db, u.id)
    assertWithin(ent.jdMatchesPerMonth, await usageCount(db, u.id, 'jd_match'), 'JD matches', tier)
    const result = matchJD(jd.parsed as ParsedJD, resume.text, (resume.parsed as { skills: string[] }).skills)
    const [row] = await db.insert(jdMatches).values({ userId: u.id, jdId: id, resumeId: resume.id, matchPercent: result.matchPercent, result }).returning()
    await db.insert(usageEvents).values({ userId: u.id, kind: 'jd_match' })
    reply.code(201)
    return { match: row }
  })
}
