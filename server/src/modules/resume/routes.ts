import { and, desc, eq, ne } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { profiles, resumes, usageEvents } from '../../db/schema.js'
import { requireUser } from '../../lib/auth.js'
import { assertWithin, getEntitlements, resumeCount, usageCount } from '../../lib/entitlements.js'
import { AppError, badRequest, notFound, planLimit } from '../../lib/errors.js'
import { idParam, parse } from '../../lib/validate.js'
import { isUnlimited } from '../../domain/plans.js'
import { detectKind, extractText, mimeFor } from './extract.js'
import { notify } from '../notifications.js'
import { atsCheck, parseResume } from './parse.js'

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024

const summary = {
  id: resumes.id, name: resumes.name, version: resumes.version, isActive: resumes.isActive,
  originalFilename: resumes.originalFilename, mimeType: resumes.mimeType, sizeBytes: resumes.sizeBytes, createdAt: resumes.createdAt,
}

export async function resumeRoutes(app: FastifyInstance) {
  const { db, storage } = app.deps

  async function owned(userId: string, id: string) {
    const [row] = await db.select().from(resumes).where(and(eq(resumes.id, id), eq(resumes.userId, userId)))
    if (!row) throw notFound('Resume')
    return row
  }

  app.post('/resumes', async (req, reply) => {
    const u = requireUser(req)
    if (!req.isMultipart()) throw badRequest('Send the file as multipart/form-data with field "file".')
    const file = await req.file({ limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } })
    if (!file) throw badRequest('No file uploaded.')
    const buf = await file.toBuffer().catch((err: { code?: string }) => {
      if (err.code === 'FST_REQ_FILE_TOO_LARGE') throw new AppError(413, 'file_too_large', 'Files must be 2 MB or smaller.')
      throw err
    })
    if (file.file.truncated) throw new AppError(413, 'file_too_large', 'Files must be 2 MB or smaller.')
    const kind = detectKind(buf, file.filename)

    const { tier, ent } = await getEntitlements(db, u.id)
    const existing = await resumeCount(db, u.id)
    if (!isUnlimited(ent.resumeVersions) && existing >= ent.resumeVersions) throw planLimit(`${tier} plan keeps ${ent.resumeVersions} resume versions. Delete one or upgrade.`)
    assertWithin(ent.resumeAnalysesPerMonth, await usageCount(db, u.id, 'resume_analysis'), 'resume analyses', tier)

    const text = await extractText(buf, kind)
    const [profile] = await db.select({ targetRole: profiles.targetRole }).from(profiles).where(eq(profiles.userId, u.id))
    const parsed = parseResume(text)
    const ats = atsCheck(parsed, text, profile?.targetRole)
    const fields = (file.fields as Record<string, { value?: string } | undefined>)
    const name = (fields.name?.value ?? '').trim().slice(0, 120) || file.filename

    const storageKey = await storage.put(u.id, buf, `.${kind}`)
    const [maxV] = await db.select({ v: resumes.version }).from(resumes).where(eq(resumes.userId, u.id)).orderBy(desc(resumes.version)).limit(1)
    const [row] = await db.insert(resumes).values({
      userId: u.id, name, version: (maxV?.v ?? 0) + 1, isActive: existing === 0, originalFilename: file.filename,
      mimeType: mimeFor[kind], sizeBytes: buf.length, storageKey, text, parsed, ats,
    }).returning()
    await db.insert(usageEvents).values({ userId: u.id, kind: 'resume_analysis' })
    await notify(db, u.id, 'resume_parsed', `Resume parsed: ${row.name}`, `ATS score ${ats.score} of 100.`, '/app/resume')
    reply.code(201)
    return { resume: row }
  })

  app.get('/resumes', async (req) => {
    const u = requireUser(req)
    const rows = await db.select(summary).from(resumes).where(eq(resumes.userId, u.id)).orderBy(desc(resumes.version))
    return { resumes: rows }
  })

  app.get('/resumes/:id', async (req) => {
    const u = requireUser(req)
    return { resume: await owned(u.id, parse(idParam, req.params).id) }
  })

  app.get('/resumes/:id/file', async (req, reply) => {
    const u = requireUser(req)
    const r = await owned(u.id, parse(idParam, req.params).id)
    const data = await storage.get(r.storageKey)
    reply.header('content-type', r.mimeType)
    reply.header('content-disposition', `attachment; filename="${r.originalFilename.replace(/[^\w.-]/g, '_')}"`)
    return reply.send(data)
  })

  /** Re-run ATS against the current target role (no new analysis credit: text is already parsed). */
  app.get('/resumes/:id/ats', async (req) => {
    const u = requireUser(req)
    const r = await owned(u.id, parse(idParam, req.params).id)
    const [profile] = await db.select({ targetRole: profiles.targetRole }).from(profiles).where(eq(profiles.userId, u.id))
    return { ats: atsCheck(parseResume(r.text), r.text, profile?.targetRole) }
  })

  app.patch('/resumes/:id', async (req) => {
    const u = requireUser(req)
    const { id } = parse(idParam, req.params)
    const body = parse(z.object({ name: z.string().trim().min(1).max(120).optional(), isActive: z.literal(true).optional() }), req.body)
    await owned(u.id, id)
    if (body.isActive) await db.update(resumes).set({ isActive: false }).where(and(eq(resumes.userId, u.id), ne(resumes.id, id)))
    const [row] = await db.update(resumes).set({ ...(body.name ? { name: body.name } : {}), ...(body.isActive ? { isActive: true } : {}) })
      .where(and(eq(resumes.id, id), eq(resumes.userId, u.id))).returning(summary)
    return { resume: row }
  })

  app.delete('/resumes/:id', async (req, reply) => {
    const u = requireUser(req)
    const r = await owned(u.id, parse(idParam, req.params).id)
    await db.delete(resumes).where(and(eq(resumes.id, r.id), eq(resumes.userId, u.id)))
    await storage.delete(r.storageKey)
    if (r.isActive) {
      const [next] = await db.select({ id: resumes.id }).from(resumes).where(eq(resumes.userId, u.id)).orderBy(desc(resumes.version)).limit(1)
      if (next) await db.update(resumes).set({ isActive: true }).where(eq(resumes.id, next.id))
    }
    reply.code(204)
  })
}
