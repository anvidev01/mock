import type { z } from 'zod'
import type { AppDeps } from '../lib/context.js'
import { aiNotConfigured } from '../lib/errors.js'
import { aiUsageEvents } from '../db/schema.js'
import { estimateCostUsd, type LLMRequest } from './provider.js'

/** Calls the configured provider and records an ai_usage_events row (tokens, estimated cost). */
export async function runAI<S extends z.ZodType>(
  deps: AppDeps, meta: { userId: string; interviewId?: string }, schema: S, req: LLMRequest,
): Promise<{ data: z.infer<S>; model: string }> {
  if (!deps.llm) throw aiNotConfigured()
  const t0 = Date.now()
  try {
    const r = await deps.llm.generateJSON(schema, req)
    await deps.db.insert(aiUsageEvents).values({
      userId: meta.userId, interviewId: meta.interviewId, task: req.task, model: r.model,
      inputTokens: r.inputTokens, outputTokens: r.outputTokens,
      estCostUsd: estimateCostUsd(r.model, r.inputTokens, r.outputTokens), latencyMs: Date.now() - t0, ok: true,
    })
    return { data: r.data, model: r.model }
  } catch (err) {
    await deps.db.insert(aiUsageEvents).values({
      userId: meta.userId, interviewId: meta.interviewId, task: req.task, model: deps.config.llmModel ?? deps.config.llmProvider,
      inputTokens: 0, outputTokens: 0, estCostUsd: 0, latencyMs: Date.now() - t0, ok: false,
    })
    throw err
  }
}
