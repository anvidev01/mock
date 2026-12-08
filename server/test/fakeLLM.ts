import type { z } from 'zod'
import type { LLMProvider, LLMRequest, LLMResult } from '../src/ai/provider.js'

/** Deterministic fake provider: reads ids and answers out of the prompt the server built. */
export class FakeLLM implements LLMProvider {
  name = 'fake'
  calls: LLMRequest[] = []
  constructor(private opts: { questions?: number; fabricate?: boolean } = {}) {}

  async generateJSON<S extends z.ZodType>(schema: S, req: LLMRequest): Promise<LLMResult<z.infer<S>>> {
    this.calls.push(req)
    const bankId = req.user.match(/id=([0-9a-f-]{36})/)?.[1] ?? null
    let out: unknown
    if (req.task === 'interview_start') {
      out = { plan: { topics: ['DBMS', 'Projects'], notes: 'Start with fundamentals' }, first: { question: 'Explain database normalization.', kind: 'fresh', reason: 'Listed DBMS as a skill.', topic: 'DBMS', bankQuestionId: bankId } }
    } else if (req.task === 'interview_turn') {
      const asked = (req.user.match(/^Q\d+ \(turn/gm) ?? []).length
      out = asked >= (this.opts.questions ?? 3)
        ? { done: true, next: null }
        : { done: false, next: { question: `Follow-up question ${asked + 1}?`, kind: asked === 1 ? 'follow_up' : 'fresh', reason: 'Answer was brief.', topic: 'DBMS', bankQuestionId: 'not-a-real-id' } }
    } else {
      const turns = [...req.user.matchAll(/^Q\d+ \(turn ([0-9a-f-]{36}), [^)]*\): .*\nA\d+: (.*)$/gm)].map((m) => ({ id: m[1], answer: m[2] }))
      const t0 = turns[0]
      out = {
        dimensions: [
          { key: 'correctness', score: 80, claims: [{ turnId: t0.id, quote: t0.answer.slice(0, 30), comment: 'Accurate definition.' }] },
          { key: 'clarity', score: 60, claims: [{ turnId: t0.id, quote: this.opts.fabricate === false ? t0.answer.slice(0, 20) : 'a sentence the candidate never said', comment: 'Fabricated.' }] },
        ],
        answerFeedback: turns.map((t) => ({ turnId: t.id, feedback: 'Add an example.' })),
        summary: 'Solid basics, thin on depth.',
        missingConcepts: [{ subject: 'DBMS', competency: 'Database design', subtopic: 'BCNF', severity: 'medium', turnId: t0.id }],
      }
    }
    return { data: schema.parse(out), model: 'fake-model', inputTokens: 100, outputTokens: 50 }
  }
}
