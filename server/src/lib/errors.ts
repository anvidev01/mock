export class AppError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message)
  }
}

export const notFound = (what = 'Resource') => new AppError(404, 'not_found', `${what} not found`)
export const badRequest = (message: string, code = 'bad_request') => new AppError(400, code, message)
export const planLimit = (message: string) => new AppError(402, 'plan_limit', message)
export const aiNotConfigured = () =>
  new AppError(503, 'ai_not_configured', 'AI provider is not configured: set LLM_API_KEY for the chosen LLM_PROVIDER, or use LLM_PROVIDER=ollama.')
