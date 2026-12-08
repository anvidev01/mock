import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { makeApp, multipartBody, signup } from './helpers.js'
import { extractJD, matchJD } from '../src/modules/jd.js'
import { parseResume } from '../src/modules/resume/parse.js'

const resumeText = readFileSync(new URL('./fixtures/resume.txt', import.meta.url), 'utf8')
const JD = `Job Title: Backend Engineer (SDE-1)
Bengaluru, India. Freshers and up to 2 years of experience.

About the role
You will build APIs that power payments for millions of merchants.

Requirements:
- Strong programming skills in Java or Go
- Experience building REST APIs with Spring Boot
- Good knowledge of PostgreSQL and Redis
- Comfortable with Docker and Git

Nice to have:
- Kafka or RabbitMQ
- Kubernetes
- Experience with AWS
`

describe('JD extraction', () => {
  it('extracts role, experience, required and preferred skills', () => {
    const jd = extractJD(JD)
    expect(jd.role).toBe('Backend Engineer (SDE-1)')
    expect(jd.experience).toMatchObject({ min: 0, max: 2 })
    expect(jd.required).toEqual(expect.arrayContaining(['Java', 'Go', 'REST APIs', 'Spring Boot', 'PostgreSQL', 'Redis', 'Docker', 'Git']))
    expect(jd.preferred).toEqual(expect.arrayContaining(['Kafka', 'RabbitMQ', 'Kubernetes', 'AWS']))
    expect(jd.required).not.toContain('Kubernetes')
  })

  it('matches against a resume with evidence lines', () => {
    const parsed = parseResume(resumeText)
    const m = matchJD(extractJD(JD), resumeText, parsed.skills)
    const by = Object.fromEntries(m.items.map((i) => [i.skill, i]))
    expect(by.PostgreSQL.status).toBe('matched')
    expect(by.PostgreSQL.evidence[0]).toContain('PostgreSQL')
    expect(by['Spring Boot'].status).toBe('missing')
    expect(by.Kubernetes.status).toBe('partial') // Docker is in the same family
    expect(by.Kubernetes.via).toBe('Docker')
    expect(by.Kafka.status).toBe('missing')
    expect(m.matchPercent).toBeGreaterThan(40)
    expect(m.matchPercent).toBeLessThan(100)
  })
})

describe('JD routes', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = await makeApp() })
  afterAll(async () => { await app.close() })

  it('creates a JD, matches a resume version, enforces ownership and Free limit', async () => {
    const u = await signup(app)
    const m = multipartBody('r.txt', Buffer.from(resumeText), 'text/plain')
    const resumeId = (await app.inject({ method: 'POST', url: '/api/v1/resumes', headers: { ...u.auth, ...m.headers }, payload: m.payload })).json().resume.id
    const created = await app.inject({ method: 'POST', url: '/api/v1/jd', headers: u.auth, payload: { text: JD } })
    expect(created.statusCode).toBe(201)
    const jd = created.json().jd
    expect(jd.title).toBe('Backend Engineer (SDE-1)')
    const match = await app.inject({ method: 'POST', url: `/api/v1/jd/${jd.id}/match`, headers: u.auth, payload: { resumeId } })
    expect(match.statusCode).toBe(201)
    expect(match.json().match.matchPercent).toBeGreaterThan(40)
    expect(match.json().match.result.summary.matched).toBeGreaterThan(3)
    const again = await app.inject({ method: 'POST', url: `/api/v1/jd/${jd.id}/match`, headers: u.auth, payload: { resumeId } })
    expect(again.statusCode).toBe(402)

    const other = await signup(app)
    expect((await app.inject({ method: 'GET', url: `/api/v1/jd/${jd.id}`, headers: other.auth })).statusCode).toBe(404)
    const ojd = (await app.inject({ method: 'POST', url: '/api/v1/jd', headers: other.auth, payload: { text: JD } })).json().jd
    // Other user's JD cannot be matched against my resume
    expect((await app.inject({ method: 'POST', url: `/api/v1/jd/${ojd.id}/match`, headers: other.auth, payload: { resumeId } })).statusCode).toBe(404)
  })
})
