import { describe, expect, it } from 'vitest'
import { buildEvaluation, verifyQuote } from '../src/modules/report/evaluate.js'
import { overallScore } from '../src/domain/rubric.js'

describe('quote verification', () => {
  const answer = 'Normalization removes redundancy.  It splits tables so each fact is stored once — like moving addresses out.'
  it('accepts exact substrings, tolerating case, whitespace and typographic quotes/dashes', () => {
    expect(verifyQuote('normalization removes redundancy', answer)).toBe(true)
    expect(verifyQuote('It splits tables so each fact is stored once - like', answer)).toBe(true)
    expect(verifyQuote('"Normalization removes redundancy."', answer)).toBe(true)
  })
  it('rejects paraphrases, fabricated text and trivially short quotes', () => {
    expect(verifyQuote('normalization eliminates redundancy', answer)).toBe(false)
    expect(verifyQuote('stored', answer)).toBe(false)
    expect(verifyQuote('anything at all here', null)).toBe(false)
  })
})

describe('buildEvaluation', () => {
  const answers = new Map([['t1', 'A B-tree keeps keys sorted so lookups take logarithmic time.'], ['t2', 'I would use a mutex around the counter.']])
  it('drops unverifiable claims, marks dimensions without evidence unassessed, computes overall from weights', () => {
    const ev = buildEvaluation('Technical', {
      dimensions: [
        { key: 'correctness', score: 90, claims: [{ turnId: 't1', quote: 'keeps keys sorted so lookups', comment: 'right' }] },
        { key: 'concepts', score: 70, claims: [{ turnId: 't2', quote: 'use a mutex around the counter', comment: 'ok' }, { turnId: 't2', quote: 'semaphores are always better', comment: 'made up' }] },
        { key: 'clarity', score: 10, claims: [{ turnId: 't1', quote: 'never said this sentence', comment: 'fake' }] },
        { key: 'depth', score: 50, claims: [{ turnId: 'unknown', quote: 'keeps keys sorted so lookups', comment: 'wrong turn' }] },
        { key: 'behavioural', score: 100, claims: [{ turnId: 't1', quote: 'keeps keys sorted so lookups', comment: 'weight 0 for Technical' }] },
      ],
      answerFeedback: [{ turnId: 't1', feedback: 'good' }, { turnId: 'ghost', feedback: 'x' }],
      summary: 's',
      missingConcepts: [{ subject: 'OS', competency: 'Concurrency', subtopic: 'Semaphores', severity: 'high', turnId: 't2' }, { subject: 'x', competency: 'y', subtopic: 'z', severity: 'low', turnId: 'ghost' }],
    }, answers)
    expect(ev.droppedClaims).toBe(3)
    const byKey = Object.fromEntries(ev.dimensions.map((d) => [d.key, d]))
    expect(byKey.correctness.assessed).toBe(true)
    expect(byKey.concepts.claims).toHaveLength(1)
    expect(byKey.clarity.assessed).toBe(false)
    expect(byKey.depth.assessed).toBe(false)
    expect(byKey.behavioural).toBeUndefined()
    // (90*20 + 70*15) / (20+15) = 81.43 -> 81
    expect(ev.overall).toBe(81)
    expect(ev.overall).toBe(overallScore('Technical', { correctness: 90, concepts: 70 }))
    expect(ev.answerFeedback).toHaveLength(1)
    expect(ev.missingConcepts).toHaveLength(1)
  })
  it('clamps scores and returns 0 overall when nothing is verifiable', () => {
    const ev = buildEvaluation('HR', { dimensions: [{ key: 'clarity', score: 140, claims: [{ turnId: 't1', quote: 'keeps keys sorted so lookups', comment: '' }] }], answerFeedback: [], summary: '', missingConcepts: [] }, answers)
    expect(ev.dimensions.find((d) => d.key === 'clarity')!.score).toBe(100)
    expect(buildEvaluation('HR', { dimensions: [], answerFeedback: [], summary: '', missingConcepts: [] }, answers).overall).toBe(0)
  })
})
