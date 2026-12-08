import { sql } from 'drizzle-orm'
import type { Db } from '../db/client.js'

export interface BankItem { id: string; text: string; type: string; subject: string; topic: string; difficulty: string }

/** RAG v1 (D6): Postgres full-text search over approved question-bank items. */
export async function retrieveQuestions(db: Db, opts: { terms: string[]; type: string; exclude: string[]; limit?: number }): Promise<BankItem[]> {
  const words = [...new Set(opts.terms.join(' ').toLowerCase().match(/[a-z][a-z0-9]{1,}/g) ?? [])].slice(0, 40)
  const limit = opts.limit ?? 6
  const exclude = opts.exclude.length ? opts.exclude : ['00000000-0000-0000-0000-000000000000']
  const excludeSql = sql.join(exclude.map((id) => sql`${id}::uuid`), sql`, `)
  const doc = sql`to_tsvector('english', text || ' ' || subject || ' ' || topic || ' ' || competency)`
  let rows: BankItem[] = []
  if (words.length) {
    const q = words.join(' | ')
    const r = await db.execute(sql`
      select id, text, type, subject, topic, difficulty, ts_rank(${doc}, to_tsquery('english', ${q})) as rank
      from questions
      where status = 'approved' and id not in (${excludeSql}) and ${doc} @@ to_tsquery('english', ${q})
      order by (type = ${opts.type}) desc, rank desc
      limit ${limit}`)
    rows = r.rows as unknown as BankItem[]
  }
  if (rows.length < limit) {
    const have = [...exclude, ...rows.map((x) => x.id)]
    const r = await db.execute(sql`
      select id, text, type, subject, topic, difficulty from questions
      where status = 'approved' and type = ${opts.type} and id not in (${sql.join(have.map((id) => sql`${id}::uuid`), sql`, `)})
      order by created_at limit ${limit - rows.length}`)
    rows = rows.concat(r.rows as unknown as BankItem[])
  }
  return rows
}
