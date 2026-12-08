/** Manual live check against the configured LLM provider (uses .env). Not part of `npm test`. Run: npx tsx test/live-smoke.ts */
import { buildApp } from '../src/app.js'
import { createDb } from '../src/db/client.js'
import { MemoryStorage } from '../src/storage/index.js'

const h = await createDb({ pgliteDir: 'memory' })
const app = await buildApp({ db: h.db, storage: new MemoryStorage(), config: { logger: false } })
if (!app.deps.llm) throw new Error('No LLM configured')
const s = (await app.inject({ method: 'POST', url: '/api/v1/auth/signup', payload: { email: 'live@example.com', password: 'livesmoke1' } })).json()
const auth = { authorization: `Bearer ${s.token}` }
const iv = (await app.inject({ method: 'POST', url: '/api/v1/interviews', headers: auth, payload: { type: 'Subject', durationMinutes: 10, focusAreas: ['DBMS normalization'] } })).json().interview
const start = await app.inject({ method: 'POST', url: `/api/v1/interviews/${iv.id}/start`, headers: auth })
console.log('start', start.statusCode, start.json().currentQuestion?.question ?? start.body)
const ans = await app.inject({ method: 'POST', url: `/api/v1/interviews/${iv.id}/answer`, headers: auth, payload: { answer: 'Normalization organises tables to reduce redundancy. For example, 2NF removes partial dependencies on a composite key, and 3NF removes transitive dependencies.' } })
console.log('answer', ans.statusCode, ans.json().currentQuestion?.question ?? ans.body.slice(0, 300))
const fin = await app.inject({ method: 'POST', url: `/api/v1/interviews/${iv.id}/finish`, headers: auth })
const r = fin.json().report
console.log('finish', fin.statusCode, r ? `overall=${r.overall} level=${r.level}` : fin.body.slice(0, 300))
const full = await app.deps.db.query.reports.findFirst()
if (full) console.log('dims assessed', (full.dimensions as { key: string; assessed: boolean }[]).filter((d) => d.assessed).map((d) => d.key).join(','), 'dropped', full.droppedClaims)
const usage = await app.deps.db.query.aiUsageEvents.findMany()
console.log('ai calls', usage.map((u) => `${u.task}:${u.model}:${u.ok}:${u.inputTokens}/${u.outputTokens}`).join(' '))
await app.close(); await h.close()
