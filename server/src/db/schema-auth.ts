// Auth extras: OAuth accounts, password reset and email verification tokens (owned by the auth agent).
import { index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { users } from './schema.js'

const id = () => uuid('id').primaryKey().defaultRandom()
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const userRef = () => uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' })

/** External identity (e.g. Google `sub`) linked to a local user. */
export const oauthAccounts = pgTable('oauth_accounts', {
  id: id(),
  provider: text('provider').notNull(), // 'google'
  subject: text('subject').notNull(),
  userId: userRef(),
  email: text('email'),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('oauth_provider_subject_idx').on(t.provider, t.subject), index('oauth_user_idx').on(t.userId)])

/** Single-use, hashed tokens for password reset and email verification. */
export const authTokens = pgTable('auth_tokens', {
  id: id(),
  userId: userRef(),
  purpose: text('purpose').notNull(), // 'password_reset' | 'email_verify'
  tokenHash: text('token_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('auth_tokens_hash_idx').on(t.tokenHash), index('auth_tokens_user_idx').on(t.userId, t.purpose)])

/** Presence of a row = the user's email is verified (kept out of the core users table). */
export const emailVerifications = pgTable('email_verifications', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  verifiedAt: timestamp('verified_at', { withTimezone: true }).notNull().defaultNow(),
})
