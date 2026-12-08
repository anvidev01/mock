/**
 * Canonical evaluation dimensions and per-interview-type weights.
 * The report, the landing sample report and the admin rubric editor all use
 * these names and weights. A session's overall score = sum(score * weight) / sum(weights of assessed dims), rounded.
 * A weight of 0 means "not assessed in this interview type".
 */
export const dimensions = [
  { key: 'correctness', name: 'Technical correctness' },
  { key: 'concepts', name: 'Conceptual understanding' },
  { key: 'problem', name: 'Problem solving' },
  { key: 'reasoning', name: 'Logical reasoning' },
  { key: 'depth', name: 'Depth of knowledge' },
  { key: 'relevance', name: 'Relevance' },
  { key: 'specificity', name: 'Specificity' },
  { key: 'clarity', name: 'Communication clarity' },
  { key: 'structure', name: 'Answer structure' },
  { key: 'ownership', name: 'Project ownership' },
  { key: 'behavioural', name: 'Behavioural responses' },
] as const

export type DimensionKey = (typeof dimensions)[number]['key']
export type InterviewType = 'Technical' | 'Resume Defense' | 'Subject' | 'DSA' | 'System design' | 'HR' | 'Behavioural'

export const weights: Record<InterviewType, Record<DimensionKey, number>> = {
  Technical:        { correctness: 20, concepts: 15, problem: 12, reasoning: 10, depth: 12, relevance: 6, specificity: 8, clarity: 7, structure: 5, ownership: 5, behavioural: 0 },
  'Resume Defense': { correctness: 12, concepts: 10, problem: 6, reasoning: 8, depth: 14, relevance: 6, specificity: 14, clarity: 6, structure: 4, ownership: 20, behavioural: 0 },
  Subject:          { correctness: 25, concepts: 25, problem: 10, reasoning: 10, depth: 15, relevance: 5, specificity: 5, clarity: 3, structure: 2, ownership: 0, behavioural: 0 },
  DSA:              { correctness: 25, concepts: 10, problem: 25, reasoning: 15, depth: 5, relevance: 3, specificity: 5, clarity: 7, structure: 5, ownership: 0, behavioural: 0 },
  'System design':  { correctness: 12, concepts: 12, problem: 18, reasoning: 15, depth: 15, relevance: 6, specificity: 8, clarity: 8, structure: 6, ownership: 0, behavioural: 0 },
  HR:               { correctness: 0, concepts: 0, problem: 0, reasoning: 10, depth: 0, relevance: 20, specificity: 15, clarity: 20, structure: 15, ownership: 0, behavioural: 20 },
  Behavioural:      { correctness: 0, concepts: 0, problem: 10, reasoning: 10, depth: 0, relevance: 15, specificity: 20, clarity: 15, structure: 10, ownership: 0, behavioural: 20 },
}

export function overallScore(type: InterviewType, scores: Partial<Record<DimensionKey, number>>) {
  const w = weights[type]
  let num = 0, den = 0
  for (const d of dimensions) {
    const s = scores[d.key]
    if (w[d.key] > 0 && s !== undefined) { num += s * w[d.key]; den += w[d.key] }
  }
  return den ? Math.round(num / den) : 0
}
