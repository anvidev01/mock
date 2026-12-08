import { z } from 'zod'
import { AppError } from './errors.js'

export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data ?? {})
  if (!r.success) {
    const msg = r.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ')
    throw new AppError(400, 'validation_error', msg)
  }
  return r.data
}

export const idParam = z.object({ id: z.uuid() })
