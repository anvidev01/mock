import { findSkills, resolveRole, roleSkills } from '../../domain/skills.js'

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

const HEADINGS: Record<string, string[]> = {
  summary: ['summary', 'professional summary', 'profile', 'objective', 'career objective', 'about me'],
  education: ['education', 'academic background', 'academics', 'educational qualifications', 'academic qualifications'],
  experience: ['experience', 'work experience', 'professional experience', 'employment', 'employment history', 'internships', 'internship', 'internship experience', 'work history'],
  projects: ['projects', 'personal projects', 'academic projects', 'key projects', 'project work'],
  skills: ['skills', 'technical skills', 'core skills', 'key skills', 'technologies', 'tech stack', 'skills and tools'],
  certifications: ['certifications', 'certificates', 'courses', 'certifications and courses'],
  achievements: ['achievements', 'awards', 'honors', 'honours', 'accomplishments', 'awards and achievements'],
  responsibilities: ['positions of responsibility', 'leadership', 'extracurricular', 'extra-curricular activities', 'activities', 'volunteering'],
  publications: ['publications', 'research'],
}

const headingLookup = new Map<string, string>()
for (const [key, names] of Object.entries(HEADINGS)) for (const n of names) headingLookup.set(n, key)

const BULLET_RE = /^\s*(?:[-*•▪◦●‣–]|\d+[.)])\s+/
const QUANT_RE = /(\d+(?:\.\d+)?\s*(?:%|x|\+|k\b|K\b|ms\b|s\b|users|requests|hrs|hours|days|lakh|crore|LPA)|₹\s?\d|\$\s?\d|\b\d{2,}\b)/

export function headingKey(line: string): string | null {
  const norm = line.trim().replace(/[:|]+$/, '').replace(/\s+/g, ' ').toLowerCase()
  if (!norm || norm.length > 40) return null
  return headingLookup.get(norm) ?? null
}

export function parseResume(text: string): ParsedResume {
  const lines = text.split('\n').map((l) => l.trim())
  const sections: Record<string, string[]> = {}
  const sectionOrder: string[] = []
  let current = 'header'
  sections.header = []
  for (const line of lines) {
    if (!line) continue
    const key = headingKey(line)
    if (key) {
      current = key
      if (!sections[key]) { sections[key] = []; sectionOrder.push(key) }
      continue
    }
    sections[current].push(line)
  }

  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? null
  const phone = [...text.matchAll(/\+?\(?\d[\d\s()-]{8,16}\d/g)].map((m) => m[0].trim())
    .find((m) => { const d = m.replace(/\D/g, '').length; return d >= 10 && d <= 13 && !/\s-\s/.test(m) }) ?? null
  const links = [...text.matchAll(/(?:https?:\/\/)?(?:www\.)?[\w-]+\.(?:com|in|io|dev|me|org|net|app)(?:\/[^\s,|)]*)?/gi)]
    .map((m) => m[0]).filter((l) => !l.includes('@') && !(email && email.endsWith(l)))
  const linkedin = links.find((l) => /linkedin\.com/i.test(l)) ?? null
  const github = links.find((l) => /github\.com/i.test(l)) ?? null
  const nameLine = sections.header.find((l) => !/[@\d]|https?:|\.com/i.test(l) && l.split(/\s+/).length <= 5 && /^[A-Za-z][A-Za-z .'-]+$/.test(l))

  const bulletSections = ['experience', 'projects', 'responsibilities', 'achievements']
  const bullets: string[] = []
  for (const [key, ls] of Object.entries(sections)) {
    for (const l of ls) {
      if (BULLET_RE.test(l) || (bulletSections.includes(key) && l.split(/\s+/).length >= 8)) bullets.push(l.replace(BULLET_RE, '').trim())
    }
  }

  const projects: ParsedResume['projects'] = []
  for (const l of sections.projects ?? []) {
    const isBullet = BULLET_RE.test(l) || l.split(/\s+/).length > 12
    if (!isBullet || projects.length === 0) projects.push({ title: l.replace(BULLET_RE, '').trim(), bullets: [], skills: [] })
    else projects[projects.length - 1].bullets.push(l.replace(BULLET_RE, '').trim())
  }
  for (const p of projects) p.skills = findSkills([p.title, ...p.bullets].join('\n'))

  return {
    contact: { name: nameLine ?? null, email, phone, linkedin, github, links: [...new Set(links)] },
    sections,
    sectionOrder,
    skills: findSkills(text),
    projects,
    bullets,
    quantifiedBullets: bullets.filter((b) => QUANT_RE.test(b)),
    wordCount: text.split(/\s+/).filter(Boolean).length,
  }
}

/** `earned` (0..weight) gives partial credit; when absent a passed check earns its full weight. */
export interface AtsCheck { id: string; category: 'contact' | 'structure' | 'content' | 'keywords'; label: string; passed: boolean; weight: number; detail: string; earned?: number }

/** Resumes shorter than this are penalised beyond the failed length check. */
export const MIN_WORDS = 250
export interface AtsResult {
  score: number
  breakdown: Record<AtsCheck['category'], { score: number; max: number }>
  checks: AtsCheck[]
  keywordCoverage: { role: string; percent: number; matched: string[]; missing: string[] }
}

const ACTION_VERBS = new Set(['built', 'developed', 'designed', 'implemented', 'led', 'created', 'improved', 'reduced', 'increased', 'optimized', 'optimised', 'automated', 'launched', 'deployed', 'architected', 'migrated', 'integrated', 'engineered', 'analyzed', 'analysed', 'managed', 'delivered', 'refactored', 'wrote', 'shipped', 'scaled', 'trained', 'organized', 'organised', 'collaborated', 'researched', 'established', 'streamlined', 'mentored', 'won', 'secured', 'achieved', 'spearheaded', 'owned', 'debugged', 'tested', 'maintained', 'contributed', 'coordinated', 'conducted', 'published', 'modelled', 'modeled', 'cut', 'boosted', 'added', 'introduced'])

export function keywordCoverage(parsed: ParsedResume, targetRole: string | null | undefined) {
  const role = resolveRole(targetRole)
  const wanted = roleSkills[role]
  const have = new Set(parsed.skills)
  const matched = wanted.filter((s) => have.has(s))
  return { role, percent: Math.round((matched.length / wanted.length) * 100), matched, missing: wanted.filter((s) => !have.has(s)) }
}

export function atsCheck(parsed: ParsedResume, text: string, targetRole: string | null | undefined): AtsResult {
  const coverage = keywordCoverage(parsed, targetRole)
  const b = parsed.bullets
  const quantRatio = b.length ? parsed.quantifiedBullets.length / b.length : 0
  const verbRatio = b.length ? b.filter((x) => ACTION_VERBS.has(x.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, ''))).length / b.length : 0
  const longBullets = b.filter((x) => x.split(/\s+/).length > 40)
  const firstPerson = (text.match(/\b(I|me|my)\b/g) ?? []).length
  const hasExpOrProjects = !!(parsed.sections.experience?.length || parsed.sections.projects?.length)
  const pct = (n: number) => `${Math.round(n * 100)}%`
  const portfolio = parsed.contact.github ?? parsed.contact.links.find((l) => !/linkedin\.com/i.test(l) && /^https?:\/\/|\/|vercel\.app|netlify\.app|github\.io/i.test(l)) ?? null

  const checks: AtsCheck[] = [
    { id: 'email', category: 'contact', label: 'Email address present', passed: !!parsed.contact.email, weight: 6, detail: parsed.contact.email ?? 'No email found' },
    { id: 'phone', category: 'contact', label: 'Phone number present', passed: !!parsed.contact.phone, weight: 4, detail: parsed.contact.phone ?? 'No phone number found' },
    { id: 'links', category: 'contact', label: 'LinkedIn profile link', passed: !!parsed.contact.linkedin, weight: 5, detail: parsed.contact.linkedin ?? 'No LinkedIn link found' },
    { id: 'portfolio', category: 'contact', label: 'GitHub or portfolio link', passed: !!portfolio, weight: 5, detail: portfolio ?? 'No GitHub or portfolio link found' },
    { id: 'education', category: 'structure', label: 'Education section', passed: !!parsed.sections.education?.length, weight: 8, detail: parsed.sections.education?.length ? 'Found' : 'Add an "Education" heading' },
    { id: 'experience_or_projects', category: 'structure', label: 'Experience or Projects section', passed: hasExpOrProjects, weight: 10, detail: hasExpOrProjects ? 'Found' : 'Add an "Experience" or "Projects" heading' },
    { id: 'skills_section', category: 'structure', label: 'Skills section', passed: !!parsed.sections.skills?.length, weight: 8, detail: parsed.sections.skills?.length ? 'Found' : 'Add a "Skills" heading so parsers can find your skills' },
    { id: 'length', category: 'structure', label: `Length between ${MIN_WORDS} and 900 words`, passed: parsed.wordCount >= MIN_WORDS && parsed.wordCount <= 900, weight: 10, detail: parsed.wordCount < MIN_WORDS ? `${parsed.wordCount} words: too short to show enough evidence (overall score reduced)` : `${parsed.wordCount} words` },
    { id: 'quantified', category: 'content', label: 'At least 30% of bullets quantified', passed: quantRatio >= 0.3, weight: 12, detail: `${parsed.quantifiedBullets.length} of ${b.length} bullets (${pct(quantRatio)}) contain a number` },
    { id: 'action_verbs', category: 'content', label: 'At least 50% of bullets start with an action verb', passed: verbRatio >= 0.5, weight: 8, detail: `${pct(verbRatio)} start with an action verb` },
    { id: 'bullet_length', category: 'content', label: 'No bullet longer than 40 words', passed: longBullets.length === 0, weight: 4, detail: longBullets.length ? `${longBullets.length} long bullet(s)` : 'OK' },
    { id: 'first_person', category: 'content', label: 'No first-person pronouns', passed: firstPerson === 0, weight: 4, detail: firstPerson ? `${firstPerson} use(s) of I/me/my` : 'OK' },
    { id: 'skills_count', category: 'keywords', label: 'At least 8 recognised skills', passed: parsed.skills.length >= 8, weight: 8, detail: `${parsed.skills.length} recognised skills` },
    // Credit is proportional to role keyword coverage, so the Keywords bar matches the coverage figure.
    { id: 'role_coverage', category: 'keywords', label: `Covers at least 70% of ${coverage.role} keywords`, passed: coverage.percent >= 70, weight: 18, earned: Math.round((18 * coverage.percent) / 100), detail: `${coverage.percent}% (${coverage.matched.length}/${coverage.matched.length + coverage.missing.length})` },
  ]
  const earned = (c: AtsCheck) => c.earned ?? (c.passed ? c.weight : 0)
  const total = checks.reduce((s, c) => s + c.weight, 0)
  const got = checks.reduce((s, c) => s + earned(c), 0)
  const breakdown = {} as AtsResult['breakdown']
  for (const c of checks) {
    breakdown[c.category] ??= { score: 0, max: 0 }
    breakdown[c.category].max += c.weight
    breakdown[c.category].score += earned(c)
  }
  // Short resumes: scale the score down in proportion to how far below MIN_WORDS they are (88 words -> x0.74).
  const shortFactor = parsed.wordCount < MIN_WORDS ? 0.6 + 0.4 * (parsed.wordCount / MIN_WORDS) : 1
  return { score: Math.round((got / total) * 100 * shortFactor), breakdown, checks, keywordCoverage: coverage }
}
