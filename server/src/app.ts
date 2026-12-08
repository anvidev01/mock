import Fastify, { type FastifyError } from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import multipart from '@fastify/multipart'
import rateLimit from '@fastify/rate-limit'
import { sql } from 'drizzle-orm'
import { loadConfig, type Config } from './config.js'
import { createDb, type Db } from './db/client.js'
import { seedQuestions } from './db/seed.js'
import { seedContent } from './seed/content.js'
import { AppError } from './lib/errors.js'
import { registerAuth } from './lib/auth.js'
import type { AppDeps } from './lib/context.js'
import type { LLMProvider } from './ai/provider.js'
import { createLLM } from './ai/factory.js'
import { LocalStorage, type Storage } from './storage/index.js'
import type { PaymentProvider } from './billing/payment.js'
import { authRoutes, profileRoutes } from './modules/auth.js'
import { resumeRoutes, MAX_UPLOAD_BYTES } from './modules/resume/routes.js'
import { jdRoutes } from './modules/jd.js'
import { interviewRoutes } from './modules/interview.js'
import { reportRoutes } from './modules/report/routes.js'
import { adminRoutes, billingRoutes, privacyRoutes } from './modules/account.js'
import { questionRoutes } from './modules/questions.js'
import { libraryRoutes } from './modules/library.js'
import { notificationRoutes } from './modules/notifications.js'
import { bookmarkRoutes } from './modules/bookmarks.js'
import { defenseRoutes } from './modules/defense.js'
import { adminConsoleRoutes, devRoutes } from './modules/admin.js'

export interface BuildOptions {
  config?: Partial<Config>
  db?: Db
  /** Pass null to force "AI not configured"; omit to build from config. */
  llm?: LLMProvider | null
  storage?: Storage
  payments?: PaymentProvider | null
}

export async function buildApp(opts: BuildOptions = {}) {
  const config = loadConfig(opts.config)
  let closeDb: (() => Promise<void>) | null = null
  let db = opts.db
  if (!db) {
    const h = await createDb({ databaseUrl: config.databaseUrl, pgliteDir: config.pgliteDir })
    db = h.db
    closeDb = h.close
  }
  await seedQuestions(db)
  await seedContent(db)

  const deps: AppDeps = {
    db, config,
    storage: opts.storage ?? new LocalStorage(config.storageDir),
    llm: opts.llm !== undefined ? opts.llm : createLLM(config),
    payments: opts.payments ?? null,
  }

  const app = Fastify({ logger: config.logger ? { level: process.env.LOG_LEVEL ?? 'info' } : false, trustProxy: true })
  app.decorate('deps', deps)
  if (closeDb) app.addHook('onClose', async () => { await closeDb!() })

  await app.register(helmet, { global: true })
  await app.register(cors, { origin: [config.webOrigin], credentials: true, methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'] })
  await app.register(cookie)
  await app.register(rateLimit, { global: false })
  await app.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 5 } })

  app.setErrorHandler((err: FastifyError | AppError, req, reply) => {
    if (err instanceof AppError) return reply.code(err.status).send({ error: { code: err.code, message: err.message } })
    const status = (err as FastifyError).statusCode ?? 500
    if (status === 429) return reply.code(429).send({ error: { code: 'rate_limited', message: 'Too many requests, slow down.' } })
    if ((err as FastifyError).code === 'FST_REQ_FILE_TOO_LARGE') return reply.code(413).send({ error: { code: 'file_too_large', message: 'Files must be 2 MB or smaller.' } })
    if (status < 500) return reply.code(status).send({ error: { code: (err as FastifyError).code?.toLowerCase() ?? 'bad_request', message: err.message } })
    req.log.error(err)
    return reply.code(500).send({ error: { code: 'internal', message: 'Something went wrong' } })
  })
  app.setNotFoundHandler((req, reply) => reply.code(404).send({ error: { code: 'not_found', message: `Route ${req.method} ${req.url} not found` } }))

  registerAuth(app)

  app.get('/health', async () => {
    await db!.execute(sql`select 1`)
    return { ok: true, db: config.databaseUrl ? 'postgres' : 'pglite', ai: deps.llm ? deps.llm.name : 'not_configured', time: new Date() }
  })

  await app.register(async (api) => {
    api.get('/health', async () => ({ ok: true, ai: deps.llm ? deps.llm.name : 'not_configured' }))
    await api.register(authRoutes)
    await api.register(profileRoutes)
    await api.register(resumeRoutes)
    await api.register(jdRoutes)
    await api.register(interviewRoutes)
    await api.register(reportRoutes)
    await api.register(billingRoutes)
    await api.register(privacyRoutes)
    await api.register(adminRoutes)
    await api.register(questionRoutes)
    await api.register(libraryRoutes)
    await api.register(notificationRoutes)
    await api.register(bookmarkRoutes)
    await api.register(defenseRoutes)
    await api.register(adminConsoleRoutes)
    await api.register(devRoutes)
  }, { prefix: '/api/v1' })

  return app
}
