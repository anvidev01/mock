import 'dotenv/config'

export interface Config {
  port: number
  host: string
  webOrigin: string
  databaseUrl?: string
  /** PGlite data dir; 'memory' for in-memory */
  pgliteDir: string
  storageDir: string
  llmProvider: 'groq' | 'ollama' | 'openrouter' | 'gemini' | 'anthropic'
  llmBaseUrl?: string
  llmApiKey?: string
  llmModel?: string
  /** Fallback key for LLM_PROVIDER=anthropic */
  anthropicApiKey?: string
  adminEmails: string[]
  cookieSecure: boolean
  authRateLimit: number
  logger: boolean
  /** Base URL of this API as the browser sees it (used for OAuth redirect URI default). */
  publicApiUrl: string
  googleClientId?: string
  googleClientSecret?: string
  googleRedirectUri: string
  smtpHost?: string
  smtpPort: number
  smtpUser?: string
  smtpPass?: string
  mailFrom: string
  /** Dev only: console mailer also appends messages (JSON lines) to this file. Unset in production/test. */
  devMailFile?: string
}

export function loadConfig(overrides: Partial<Config> = {}): Config {
  const env = process.env
  return {
    port: Number(env.PORT ?? 8787),
    host: env.HOST ?? '127.0.0.1',
    webOrigin: env.WEB_ORIGIN ?? 'http://localhost:5173',
    databaseUrl: env.DATABASE_URL || undefined,
    pgliteDir: env.PGLITE_DIR ?? './.data/pg',
    storageDir: env.STORAGE_DIR ?? './.data/uploads',
    llmProvider: (env.LLM_PROVIDER || 'groq') as Config['llmProvider'],
    llmBaseUrl: env.LLM_BASE_URL || undefined,
    llmApiKey: env.LLM_API_KEY || undefined,
    llmModel: env.LLM_MODEL || undefined,
    anthropicApiKey: env.ANTHROPIC_API_KEY || undefined,
    adminEmails: (env.ADMIN_EMAILS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
    cookieSecure: env.NODE_ENV === 'production',
    authRateLimit: Number(env.AUTH_RATE_LIMIT ?? 10),
    logger: true,
    publicApiUrl: env.PUBLIC_API_URL ?? 'http://localhost:8787',
    googleClientId: env.GOOGLE_CLIENT_ID || undefined,
    googleClientSecret: env.GOOGLE_CLIENT_SECRET || undefined,
    googleRedirectUri: env.GOOGLE_REDIRECT_URI || `${env.PUBLIC_API_URL ?? 'http://localhost:8787'}/api/v1/auth/google/callback`,
    smtpHost: env.SMTP_HOST || undefined,
    smtpPort: Number(env.SMTP_PORT ?? 587),
    smtpUser: env.SMTP_USER || undefined,
    smtpPass: env.SMTP_PASS || undefined,
    mailFrom: env.MAIL_FROM || 'Mocklingo <no-reply@mocklingo.local>',
    devMailFile: env.NODE_ENV === 'production' || env.NODE_ENV === 'test' ? undefined : (env.DEV_MAIL_FILE ?? './.data/dev-mail.log'),
    ...overrides,
  }
}
