import { z } from 'zod'
import { AppError } from '../lib/errors.js'
import type { LLMProvider, LLMRequest, LLMResult } from './provider.js'

/**
 * OpenAI-compatible chat completions provider (plain fetch). Covers Groq, OpenRouter,
 * Google Gemini's OpenAI-compatible endpoint and local Ollama.
 * JSON mode via response_format json_object; output validated with Zod; one retry on invalid JSON.
 * UNVERIFIED against live endpoints in this repo; covered by unit tests with a mocked fetch.
 */
export class OpenAICompatibleProvider implements LLMProvider {
  constructor(
    public name: string,
    private baseURL: string,
    private apiKey: string | undefined,
    private model: string,
    private fetchImpl: typeof fetch = fetch,
  ) {}

  private async call(messages: { role: string; content: string }[], maxTokens: number, attempt = 0): Promise<{ content: string; finish?: string; model: string; inputTokens: number; outputTokens: number; detail: string }> {
    let res: Response
    try {
      res = await this.fetchImpl(`${this.baseURL.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}) },
        body: JSON.stringify({ model: this.model, messages, max_tokens: maxTokens, temperature: 0.4, response_format: { type: 'json_object' } }),
        signal: AbortSignal.timeout(120_000),
      })
    } catch {
      throw new AppError(503, 'ai_unreachable', `AI provider "${this.name}" could not be reached at ${this.baseURL}.`)
    }
    if (res.status === 401 || res.status === 403) throw new AppError(503, 'ai_not_configured', `AI provider "${this.name}" rejected the API key.`)
    if (res.status === 429) {
      // Free tiers (e.g. Groq) rate-limit per minute. Wait as told (capped) and retry a few times before giving up.
      if (attempt < 3) {
        const ra = Number(res.headers.get('retry-after'))
        const waitMs = Math.min(Number.isFinite(ra) && ra > 0 ? ra * 1000 : 2000 * 2 ** attempt, 20_000)
        await new Promise(r => setTimeout(r, waitMs))
        return this.call(messages, maxTokens, attempt + 1)
      }
      throw new AppError(503, 'ai_rate_limited', 'AI provider is rate limited, try again shortly.')
    }
    if (res.status === 404) throw new AppError(502, 'ai_model_not_found', `AI provider "${this.name}" has no model "${this.model}" (check LLM_MODEL).`)
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 500)
      // Groq rejects JSON-mode output that fails its own JSON check with 400 json_validate_failed: treat as invalid JSON (retryable).
      if (res.status === 400 && /json_validate_failed/.test(detail)) return { content: '', finish: 'invalid_json', model: this.model, inputTokens: 0, outputTokens: 0, detail }
      throw new AppError(502, 'ai_error', `AI provider error (${res.status}): ${detail.slice(0, 200)}`)
    }
    const body = (await res.json()) as {
      model?: string
      choices?: { message?: { content?: string }; finish_reason?: string }[]
      usage?: { prompt_tokens?: number; completion_tokens?: number }
    }
    return {
      content: body.choices?.[0]?.message?.content ?? '',
      finish: body.choices?.[0]?.finish_reason,
      model: body.model ?? this.model,
      inputTokens: body.usage?.prompt_tokens ?? 0,
      outputTokens: body.usage?.completion_tokens ?? 0,
      detail: '',
    }
  }

  async generateJSON<S extends z.ZodType>(schema: S, req: LLMRequest): Promise<LLMResult<z.infer<S>>> {
    const jsonSchema = JSON.stringify(z.toJSONSchema(schema))
    const messages = [
      { role: 'system', content: `${req.system}\n\nRespond with a single JSON object only, matching this JSON Schema:\n${jsonSchema}` },
      { role: 'user', content: req.user },
    ]
    let inputTokens = 0, outputTokens = 0, model = this.model
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await this.call(messages, req.maxTokens ?? 4096)
      inputTokens += r.inputTokens; outputTokens += r.outputTokens; model = r.model
      let problem: string
      try {
        const checked = schema.safeParse(JSON.parse(r.content))
        if (checked.success) return { data: checked.data, model, inputTokens, outputTokens }
        problem = checked.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
      } catch {
        problem = r.finish === 'length' ? 'output was truncated' : 'output was not valid JSON'
      }
      messages.push({ role: 'assistant', content: r.content }, { role: 'user', content: `That response was invalid (${problem}). Return only the corrected JSON object.` })
    }
    throw new AppError(502, 'ai_invalid_output', 'AI output did not match the expected schema.')
  }
}
