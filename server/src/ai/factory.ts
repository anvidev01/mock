import type { Config } from '../config.js'
import { AnthropicProvider } from './anthropic.js'
import { OpenAICompatibleProvider } from './openai-compatible.js'
import type { LLMProvider } from './provider.js'

export type ProviderName = 'groq' | 'ollama' | 'openrouter' | 'gemini' | 'anthropic'

export const providerDefaults: Record<ProviderName, { baseURL: string; model: string; needsKey: boolean }> = {
  groq: { baseURL: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', needsKey: true },
  ollama: { baseURL: 'http://localhost:11434/v1', model: 'llama3.1:8b', needsKey: false },
  openrouter: { baseURL: 'https://openrouter.ai/api/v1', model: 'meta-llama/llama-3.3-70b-instruct:free', needsKey: true },
  gemini: { baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash', needsKey: true },
  anthropic: { baseURL: 'https://api.anthropic.com', model: 'claude-opus-5-5', needsKey: true },
}

/** Returns null when the chosen provider needs a key and none is set (AI endpoints then return 503 ai_not_configured). */
export function createLLM(config: Config): LLMProvider | null {
  const name = config.llmProvider
  const d = providerDefaults[name]
  if (!d) throw new Error(`Unknown LLM_PROVIDER "${name}"`)
  const model = config.llmModel || d.model
  if (name === 'anthropic') {
    const key = config.llmApiKey || config.anthropicApiKey
    return key ? new AnthropicProvider(key, model) : null
  }
  if (d.needsKey && !config.llmApiKey) return null
  return new OpenAICompatibleProvider(name, config.llmBaseUrl || d.baseURL, config.llmApiKey, model)
}
