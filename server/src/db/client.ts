import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as coreSchema from './schema.js'
import * as contentSchema from './schema-content.js'
import * as defenseSchema from './schema-defense.js'
import * as authSchema from './schema-auth.js'

const schema = { ...coreSchema, ...contentSchema, ...defenseSchema, ...authSchema }

export type Db = NodePgDatabase<typeof schema>
export interface DbHandle { db: Db; close: () => Promise<void> }

const migrationsFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../drizzle')

/** Connects to Postgres (DATABASE_URL) or embedded PGlite, then applies migrations. */
export async function createDb(opts: { databaseUrl?: string; pgliteDir: string }): Promise<DbHandle> {
  if (opts.databaseUrl) {
    const pg = await import('pg')
    const { drizzle } = await import('drizzle-orm/node-postgres')
    const { migrate } = await import('drizzle-orm/node-postgres/migrator')
    const pool = new pg.default.Pool({ connectionString: opts.databaseUrl })
    const db = drizzle(pool, { schema })
    await migrate(db, { migrationsFolder })
    return { db, close: () => pool.end() }
  }
  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const { migrate } = await import('drizzle-orm/pglite/migrator')
  let client
  if (opts.pgliteDir === 'memory') client = new PGlite()
  else {
    mkdirSync(opts.pgliteDir, { recursive: true })
    client = new PGlite(opts.pgliteDir)
  }
  const db = drizzle(client, { schema })
  await migrate(db, { migrationsFolder })
  return { db: db as unknown as Db, close: () => client.close() }
}
