import type { z } from 'zod'

export type AITask = 'interview_start' | 'interview_turn' | 'evaluate' | 'defense_evaluate'

export interface LLMRequest { task: AITask; system: string; user: string; maxTokens?: number }
export interface LLMResult<T> { data: T; model: string; inputTokens: number; outputTokens: number }

/** Provider-independent LLM interface (D5). Output is structured JSON validated with Zod. */
export interface LLMProvider {
  name: string
  generateJSON<S extends z.ZodType>(schema: S, req: LLMRequest): Promise<LLMResult<z.infer<S>>>
}

/** USD per 1M tokens, for estimated cost in ai_usage_events. Free-tier providers (Groq, OpenRouter :free, Ollama) are not listed and estimate as 0. */
export const modelPricing: Record<string, { input: number; output: number }> = {
  'claude-opus-5-5': { input: 4, output: 20 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
}

export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number) {
  const p = modelPricing[model] ?? { input: 0, output: 0 }
  return (inputTokens * p.input + outputTokens * p.output) / 1_000_000
}
