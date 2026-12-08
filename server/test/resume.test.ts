import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { makeApp, multipartBody, signup } from './helpers.js'
import { makeDocx, makePdf } from './docs.js'
import { subscriptions } from '../src/db/schema.js'

const fixture = readFileSync(new URL('./fixtures/resume.txt', import.meta.url))
let app: FastifyInstance
beforeAll(async () => { app = await makeApp() })
afterAll(async () => { await app.close() })

async function upload(auth: Record<string, string>, filename: string, buf: Buffer, type: string, fields?: Record<string, string>) {
  const m = multipartBody(filename, buf, type, fields)
  return app.inject({ method: 'POST', url: '/api/v1/resumes', headers: { ...auth, ...m.headers }, payload: m.payload })
}

describe('resume upload, parse and ATS', () => {
  it('parses a TXT resume deterministically', async () => {
    const u = await signup(app)
    await app.inject({ method: 'PATCH', url: '/api/v1/profile', headers: u.auth, payload: { targetRole: 'Backend Engineer (SDE-1)' } })
    const res = await upload(u.auth, 'riya.txt', fixture, 'text/plain', { name: 'Backend v1' })
    expect(res.statusCode).toBe(201)
    const r = res.json().resume
    expect(r.name).toBe('Backend v1')
    expect(r.isActive).toBe(true)
    expect(r.parsed.contact).toMatchObject({ name: 'Riya Sharma', email: 'riya.sharma@example.com', phone: '+91 98765 43210' })
    expect(r.parsed.contact.linkedin).toContain('linkedin.com/in/riyasharma')
    expect(r.parsed.sectionOrder).toEqual(['summary', 'education', 'experience', 'projects', 'skills', 'achievements'])
    for (const s of ['Node.js', 'Express', 'PostgreSQL', 'Redis', 'Docker', 'React', 'TypeScript', 'Java', 'CI/CD', 'AWS', 'WebSockets'])
      expect(r.parsed.skills).toContain(s)
    expect(r.parsed.skills).not.toContain('C')
    expect(r.parsed.projects.map((p: { title: string }) => p.title)).toEqual(['CampusCart - marketplace for students', 'StudySync - real-time study rooms'])
    expect(r.parsed.quantifiedBullets).toContain('Reduced p95 latency of the reports endpoint by 38% by adding Redis caching and PostgreSQL indexes')
    expect(r.ats.keywordCoverage.role).toBe('Backend Engineer')
    expect(r.ats.keywordCoverage.percent).toBeGreaterThanOrEqual(80)
    const byId = Object.fromEntries(r.ats.checks.map((c: { id: string; passed: boolean }) => [c.id, c.passed]))
    expect(byId).toMatchObject({ email: true, phone: true, links: true, portfolio: true, education: true, skills_section: true, quantified: true, action_verbs: true, first_person: true })
    expect(r.ats.score).toBeGreaterThanOrEqual(80)
    expect(r.ats.breakdown.contact).toEqual({ score: 20, max: 20 })
  })

  it('extracts text from a generated DOCX and a generated PDF', async () => {
    const a = await signup(app)
    const docx = await upload(a.auth, 'resume.docx', await makeDocx(fixture.toString()), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    expect(docx.statusCode).toBe(201)
    expect(docx.json().resume.parsed.contact.email).toBe('riya.sharma@example.com')
    expect(docx.json().resume.parsed.skills).toContain('PostgreSQL')

    const b = await signup(app)
    const pdf = await upload(b.auth, 'resume.pdf', makePdf(fixture.toString().split('\n')), 'application/pdf')
    expect(pdf.statusCode).toBe(201)
    expect(pdf.json().resume.mimeType).toBe('application/pdf')
    expect(pdf.json().resume.parsed.contact.email).toBe('riya.sharma@example.com')
    expect(pdf.json().resume.parsed.skills).toContain('Redis')
  })

  it('rejects wrong types, mismatched magic bytes and oversized files', async () => {
    const u = await signup(app)
    expect((await upload(u.auth, 'evil.exe', Buffer.from('MZ\x90\x00binary'), 'application/octet-stream')).json().error.code).toBe('unsupported_file')
    expect((await upload(u.auth, 'fake.pdf', fixture, 'application/pdf')).statusCode).toBe(400)
    expect((await upload(u.auth, 'pdf-as.txt', makePdf(['hello']), 'text/plain')).statusCode).toBe(400)
    const big = Buffer.alloc(2 * 1024 * 1024 + 10, 'a')
    const res = await upload(u.auth, 'big.txt', big, 'text/plain')
    expect(res.statusCode).toBe(413)
    expect(res.json().error.code).toBe('file_too_large')
  })

  it('isolates resumes between users', async () => {
    const a = await signup(app)
    const b = await signup(app)
    const id = (await upload(a.auth, 'a.txt', fixture, 'text/plain')).json().resume.id
    for (const url of [`/api/v1/resumes/${id}`, `/api/v1/resumes/${id}/file`, `/api/v1/resumes/${id}/ats`]) {
      const res = await app.inject({ method: 'GET', url, headers: b.auth })
      expect(res.statusCode).toBe(404)
    }
    expect((await app.inject({ method: 'PATCH', url: `/api/v1/resumes/${id}`, headers: b.auth, payload: { name: 'stolen' } })).statusCode).toBe(404)
    expect((await app.inject({ method: 'DELETE', url: `/api/v1/resumes/${id}`, headers: b.auth })).statusCode).toBe(404)
    expect((await app.inject({ method: 'GET', url: '/api/v1/resumes', headers: b.auth })).json().resumes).toHaveLength(0)
    const own = await app.inject({ method: 'GET', url: `/api/v1/resumes/${id}/file`, headers: a.auth })
    expect(own.statusCode).toBe(200)
    expect(own.body).toContain('Riya Sharma')
  })

  it('enforces Free limits and manages versions (rename, set active, delete)', async () => {
    const u = await signup(app)
    expect((await upload(u.auth, 'v1.txt', fixture, 'text/plain')).statusCode).toBe(201)
    const second = await upload(u.auth, 'v2.txt', fixture, 'text/plain')
    expect(second.statusCode).toBe(402) // Free: 1 resume analysis per month
    await app.deps.db.insert(subscriptions).values({ userId: u.user.id, tier: 'Pro', status: 'active' })
    const v2 = (await upload(u.auth, 'v2.txt', fixture, 'text/plain')).json().resume
    expect(v2.version).toBe(2)
    expect(v2.isActive).toBe(false)
    expect((await app.inject({ method: 'PATCH', url: `/api/v1/resumes/${v2.id}`, headers: u.auth, payload: { name: 'Data v2', isActive: true } })).json().resume).toMatchObject({ name: 'Data v2', isActive: true })
    const list = (await app.inject({ method: 'GET', url: '/api/v1/resumes', headers: u.auth })).json().resumes
    expect(list.map((r: { isActive: boolean }) => r.isActive)).toEqual([true, false])
    expect((await app.inject({ method: 'DELETE', url: `/api/v1/resumes/${v2.id}`, headers: u.auth })).statusCode).toBe(204)
    const after = (await app.inject({ method: 'GET', url: '/api/v1/resumes', headers: u.auth })).json().resumes
    expect(after).toHaveLength(1)
    expect(after[0].isActive).toBe(true)
  })
})
