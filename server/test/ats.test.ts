import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { atsCheck, parseResume } from '../src/modules/resume/parse.js'

const read = (f: string) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8')
const run = (text: string, role = 'Backend Engineer') => atsCheck(parseResume(text), text, role)

describe('ATS scoring', () => {
  it('penalises a short resume with no profile links', () => {
    const r = run(read('resume-short.txt'))
    const byId = Object.fromEntries(r.checks.map((c) => [c.id, c.passed]))
    expect(parseResume(read('resume-short.txt')).wordCount).toBeLessThan(120)
    expect(byId).toMatchObject({ length: false, links: false, portfolio: false })
    expect(r.score).toBeLessThan(65)
  })

  it('Keywords credit follows role keyword coverage instead of a pass/fail threshold', () => {
    const r = run(read('resume-short.txt'))
    const { percent } = r.keywordCoverage
    expect(percent).toBeGreaterThan(40)
    expect(percent).toBeLessThan(80)
    const cov = r.checks.find((c) => c.id === 'role_coverage')!
    expect(cov.earned).toBe(Math.round((18 * percent) / 100))
    expect(r.breakdown.keywords.score).toBeLessThan(r.breakdown.keywords.max)
  })

  it('a complete resume still scores well, and the same text without links scores lower', () => {
    const full = read('resume.txt')
    const a = run(full)
    expect(a.score).toBeGreaterThanOrEqual(80)
    const noLinks = full.replace(/\s*\|\s*linkedin\.com\S*/, '').replace(/\s*\|\s*github\.com\S*/, '')
    expect(run(noLinks).score).toBeLessThan(a.score)
  })
})
