import type { Config } from '../config.js'
import type { Db } from '../db/client.js'
import type { LLMProvider } from '../ai/provider.js'
import type { Storage } from '../storage/index.js'
import type { PaymentProvider } from '../billing/payment.js'

export interface AppDeps {
  db: Db
  config: Config
  storage: Storage
  llm: LLMProvider | null
  payments: PaymentProvider | null
}

export interface AuthUser { id: string; email: string; role: string }

declare module 'fastify' {
  interface FastifyInstance { deps: AppDeps }
  interface FastifyRequest { user: AuthUser | null; sessionId: string | null }
}
