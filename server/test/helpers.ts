import type { FastifyInstance } from 'fastify'
import { buildApp } from '../src/app.js'
import { createDb } from '../src/db/client.js'
import type { LLMProvider } from '../src/ai/provider.js'
import { MemoryStorage } from '../src/storage/index.js'

export async function makeApp(opts: { llm?: LLMProvider | null } = {}) {
  const h = await createDb({ pgliteDir: 'memory' })
  const app = await buildApp({
    db: h.db, storage: new MemoryStorage(), llm: opts.llm ?? null,
    config: { logger: false, authRateLimit: 1000, llmProvider: 'groq', llmApiKey: undefined },
  })
  app.addHook('onClose', async () => { await h.close() })
  return app
}

let n = 0
export async function signup(app: FastifyInstance, email = `user${++n}-${Date.now()}@example.com`, password = 'correct horse battery') {
  const res = await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email, password } })
  if (res.statusCode !== 201) throw new Error(`signup failed ${res.statusCode} ${res.body}`)
  const body = res.json()
  return { token: body.token as string, user: body.user as { id: string; email: string }, email, password, auth: { authorization: `Bearer ${body.token}` } }
}

export function multipartBody(filename: string, content: Buffer, contentType: string, fields: Record<string, string> = {}) {
  const boundary = '----mocklingo' + Math.random().toString(16).slice(2)
  const parts: Buffer[] = []
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`))
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`))
  parts.push(content, Buffer.from(`\r\n--${boundary}--\r\n`))
  return { payload: Buffer.concat(parts), headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } }
}
