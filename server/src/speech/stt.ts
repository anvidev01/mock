/**
 * [planned] Server-side speech-to-text (D7). Browser Web Speech stays the default.
 * Intended first implementation: Groq Whisper (whisper-large-v3, free tier) via
 * POST https://api.groq.com/openai/v1/audio/transcriptions. Not implemented or routed yet.
 */
export interface SpeechToText {
  name: string
  transcribe(audio: Buffer, mimeType: string, language?: string): Promise<{ text: string; durationSeconds: number }>
}
