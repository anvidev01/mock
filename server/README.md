# Mocklingo API (`server/`)

Fastify + TypeScript + Drizzle (Postgres, or embedded PGlite). See `../docs/ARCHITECTURE.md` for the design and the full API reference.

## Running

```bash
cd server
npm install
cp .env.example .env        # optional; everything has defaults
npm run dev                 # http://127.0.0.1:8787 (tsx watch)
npm test                    # vitest, in-memory PGlite, fake AI provider
npm run typecheck
```

From the repo root: `npm run server:dev` and `npm run server:test`.

- **Database:** with `DATABASE_URL` unset the server uses PGlite at `server/.data/pg`. Migrations in `server/drizzle/` run on startup and the question bank is seeded. After changing `src/db/schema.ts`, run `npm run db:generate` to write a new migration.
- **AI:** set `LLM_PROVIDER` and `LLM_API_KEY` (Groq free tier is the default; `LLM_PROVIDER=ollama` needs no key). Without a required key the AI endpoints (`/interviews/:id/start`, `/answer`, `/finish`) return `503 ai_not_configured`; everything else works. `npx tsx test/live-smoke.ts` runs one real interview against the configured provider (uses your quota; not part of `npm test`).
- **Files:** uploads are stored privately under `STORAGE_DIR` (default `server/.data/uploads`) and served only through `GET /api/v1/resumes/:id/file`.
- **Admin:** emails listed in `ADMIN_EMAILS` get the admin role at signup. Admins can set a user's tier with `PATCH /api/v1/admin/users/:id` (no payments yet).
- **Auth from the web app:** send requests with `credentials: 'include'`; the `ml_session` cookie is httpOnly, SameSite=Lax. Mobile clients use `Authorization: Bearer <token>` from the signup/login response.
