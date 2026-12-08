import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import type { z } from 'zod'
import { AppError } from '../lib/errors.js'
import type { LLMProvider, LLMRequest, LLMResult } from './provider.js'

/**
 * Anthropic Claude implementation using structured outputs (output_config.format).
 * UNVERIFIED: not exercised against the live API in this repo (no key available).
 */
export class AnthropicProvider implements LLMProvider {
  name = 'anthropic'
  private client: Anthropic

  constructor(apiKey: string, private model: string) {
    this.client = new Anthropic({ apiKey })
  }

  async generateJSON<S extends z.ZodType>(schema: S, req: LLMRequest): Promise<LLMResult<z.infer<S>>> {
    let res
    try {
      res = await this.client.messages.parse({
        model: this.model,
        max_tokens: req.maxTokens ?? 16000,
        system: req.system,
        messages: [{ role: 'user', content: req.user }],
        output_config: { effort: req.task === 'evaluate' ? 'high' : 'medium', format: zodOutputFormat(schema as never) },
      })
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) throw new AppError(503, 'ai_rate_limited', 'AI provider is rate limited, try again shortly.')
      if (err instanceof Anthropic.AuthenticationError) throw new AppError(503, 'ai_not_configured', 'AI provider rejected the API key.')
      if (err instanceof Anthropic.APIError) throw new AppError(502, 'ai_error', `AI provider error (${err.status ?? 'network'}).`)
      throw err
    }
    if (res.stop_reason === 'refusal') throw new AppError(502, 'ai_refused', 'The AI provider declined this request.')
    if (res.stop_reason === 'max_tokens') throw new AppError(502, 'ai_truncated', 'AI output was truncated.')
    const checked = schema.safeParse(res.parsed_output)
    if (!checked.success) throw new AppError(502, 'ai_invalid_output', 'AI output did not match the expected schema.')
    return { data: checked.data, model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens }
  }
}
