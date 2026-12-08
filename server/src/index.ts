import { buildApp } from './app.js'
import { purgeDeletedAccounts } from './modules/account.js'

const app = await buildApp()
const { port, host } = app.deps.config
await app.listen({ port, host })
if (!app.deps.llm) app.log.warn(`AI not configured for LLM_PROVIDER=${app.deps.config.llmProvider}: AI endpoints will return 503 ai_not_configured`)

const purge = async () => {
  try {
    const n = await purgeDeletedAccounts(app.deps.db, app.deps.storage)
    if (n) app.log.info({ purged: n }, 'purged accounts past deletion grace period')
  } catch (err) { app.log.error(err) }
}
await purge()
const timer = setInterval(purge, 6 * 3600_000)
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, async () => { clearInterval(timer); await app.close(); process.exit(0) })
