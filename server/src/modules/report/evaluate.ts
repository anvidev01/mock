import { dimensions, overallScore, weights, type DimensionKey, type InterviewType } from '../../domain/rubric.js'
import type { EvalOut } from '../../ai/schemas.js'

export interface VerifiedClaim { turnId: string; quote: string; comment: string }
export interface DimensionResult { key: DimensionKey; name: string; weight: number; score: number | null; assessed: boolean; claims: VerifiedClaim[]; droppedClaims: number }

export const normalizeText = (s: string) =>
  s.toLowerCase()
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()

const MIN_QUOTE_CHARS = 12

/** A quote is verified only if (normalised) it is a substring of the cited turn's answer. */
export function verifyQuote(quote: string, answer: string | null | undefined): boolean {
  if (!answer) return false
  const q = normalizeText(quote).replace(/^["'.…\s]+|["'.…\s]+$/g, '')
  if (q.length < MIN_QUOTE_CHARS) return false
  return normalizeText(answer).includes(q)
}

/**
 * Drops every claim whose quote does not appear in the cited turn. A dimension left with no
 * verified evidence is marked unassessed and excluded from the overall score.
 * The overall score is computed here from rubric weights, never taken from the model.
 */
export function buildEvaluation(type: InterviewType, out: EvalOut, answers: Map<string, string | null>) {
  const w = weights[type]
  let dropped = 0
  const byKey = new Map(out.dimensions.map((d) => [d.key as DimensionKey, d]))
  const result: DimensionResult[] = []
  for (const d of dimensions) {
    const weight = w[d.key]
    if (weight === 0) continue
    const raw = byKey.get(d.key)
    const claims: VerifiedClaim[] = []
    let droppedHere = 0
    for (const c of raw?.claims ?? []) {
      if (answers.has(c.turnId) && verifyQuote(c.quote, answers.get(c.turnId))) claims.push({ turnId: c.turnId, quote: c.quote.trim(), comment: c.comment })
      else droppedHere++
    }
    dropped += droppedHere
    const assessed = !!raw && claims.length > 0 && Number.isFinite(raw.score)
    const score = assessed ? Math.max(0, Math.min(100, Math.round(raw!.score))) : null
    result.push({ key: d.key, name: d.name, weight, score, assessed, claims, droppedClaims: droppedHere })
  }
  const scores: Partial<Record<DimensionKey, number>> = {}
  for (const r of result) if (r.assessed && r.score !== null) scores[r.key] = r.score
  const overall = overallScore(type, scores)
  const answerFeedback = out.answerFeedback.filter((f) => answers.has(f.turnId))
  const missingConcepts = out.missingConcepts.filter((m) => answers.has(m.turnId))
  return { overall, dimensions: result, droppedClaims: dropped, answerFeedback, missingConcepts, summary: out.summary }
}
