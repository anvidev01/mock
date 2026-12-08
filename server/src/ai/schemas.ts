import { z } from 'zod'
import { dimensionKeys } from '../domain/rubric.js'

// No numeric bounds in the schemas sent to the model; ranges are enforced in code.
export const QuestionOut = z.object({
  question: z.string(),
  kind: z.enum(['fresh', 'follow_up']),
  reason: z.string(),
  topic: z.string(),
  bankQuestionId: z.string().nullable(),
})
export type QuestionOut = z.infer<typeof QuestionOut>

export const StartOut = z.object({
  plan: z.object({ topics: z.array(z.string()), notes: z.string() }),
  first: QuestionOut,
})

export const TurnOut = z.object({
  done: z.boolean(),
  next: QuestionOut.nullable(),
})

export const Claim = z.object({ turnId: z.string(), quote: z.string(), comment: z.string() })
export type Claim = z.infer<typeof Claim>

export const EvalOut = z.object({
  dimensions: z.array(z.object({
    key: z.enum(dimensionKeys as [string, ...string[]]),
    score: z.number(),
    claims: z.array(Claim),
  })),
  answerFeedback: z.array(z.object({ turnId: z.string(), feedback: z.string() })),
  summary: z.string(),
  missingConcepts: z.array(z.object({
    subject: z.string(),
    competency: z.string(),
    subtopic: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
    turnId: z.string(),
  })),
})
export type EvalOut = z.infer<typeof EvalOut>
