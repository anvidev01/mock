import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { OpenAICompatibleProvider } from '../src/ai/openai-compatible.js'
import { createLLM } from '../src/ai/factory.js'
import { loadConfig } from '../src/config.js'

const Schema = z.object({ done: z.boolean(), next: z.string().nullable() })
const req = { task: 'interview_turn' as const, system: 'sys', user: 'u' }

function mockFetch(responses: (string | Error | { status: number })[]) {
  const bodies: unknown[] = []
  const f = (async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(init.body as string))
    const r = responses.shift()!
    if (r instanceof Error) throw r
    if (typeof r === 'object') return new Response('{}', { status: r.status })
    return new Response(JSON.stringify({ model: 'llama-test', choices: [{ message: { content: r }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5 } }), { status: 200 })
  }) as unknown as typeof fetch
  return { f, bodies }
}

describe('OpenAI-compatible provider', () => {
  it('sends JSON mode and validates the output', async () => {
    const { f, bodies } = mockFetch([JSON.stringify({ done: false, next: 'Q?' })])
    const p = new OpenAICompatibleProvider('groq', 'https://example.test/v1', 'k', 'm', f)
    const r = await p.generateJSON(Schema, req)
    expect(r).toMatchObject({ data: { done: false, next: 'Q?' }, model: 'llama-test', inputTokens: 10, outputTokens: 5 })
    expect(bodies[0]).toMatchObject({ model: 'm', response_format: { type: 'json_object' } })
  })

  it('retries once on invalid JSON, then fails with ai_invalid_output', async () => {
    const ok = mockFetch(['not json', JSON.stringify({ done: true, next: null })])
    const r = await new OpenAICompatibleProvider('groq', 'https://x/v1', 'k', 'm', ok.f).generateJSON(Schema, req)
    expect(r.data.done).toBe(true)
    expect(r.inputTokens).toBe(20)
    expect((ok.bodies[1] as { messages: unknown[] }).messages).toHaveLength(4)
    const bad = mockFetch(['{"done": "yes"}', 'nope'])
    await expect(new OpenAICompatibleProvider('groq', 'https://x/v1', 'k', 'm', bad.f).generateJSON(Schema, req)).rejects.toMatchObject({ status: 502, code: 'ai_invalid_output' })
  })

  it('maps network failure to 503 ai_unreachable and 401 to ai_not_configured', async () => {
    await expect(new OpenAICompatibleProvider('ollama', 'http://localhost:1/v1', undefined, 'm', mockFetch([new TypeError('fetch failed')]).f).generateJSON(Schema, req))
      .rejects.toMatchObject({ status: 503, code: 'ai_unreachable' })
    await expect(new OpenAICompatibleProvider('groq', 'https://x/v1', 'bad', 'm', mockFetch([{ status: 401 }]).f).generateJSON(Schema, req))
      .rejects.toMatchObject({ status: 503, code: 'ai_not_configured' })
  })
})

describe('provider factory', () => {
  it('returns null when the chosen provider needs a key and none is set', () => {
    expect(createLLM(loadConfig({ llmProvider: 'groq', llmApiKey: undefined }))).toBeNull()
    expect(createLLM(loadConfig({ llmProvider: 'anthropic', llmApiKey: undefined, anthropicApiKey: undefined }))).toBeNull()
  })
  it('builds Ollama without a key and Groq/Anthropic with one', () => {
    expect(createLLM(loadConfig({ llmProvider: 'ollama', llmApiKey: undefined }))?.name).toBe('ollama')
    expect(createLLM(loadConfig({ llmProvider: 'groq', llmApiKey: 'k' }))?.name).toBe('groq')
    expect(createLLM(loadConfig({ llmProvider: 'anthropic', llmApiKey: 'k' }))?.name).toBe('anthropic')
  })
})
