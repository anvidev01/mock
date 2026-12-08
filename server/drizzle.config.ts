import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: ['./src/db/schema.ts', './src/db/schema-content.ts', './src/db/schema-defense.ts', './src/db/schema-auth.ts'],
  out: './drizzle',
})
