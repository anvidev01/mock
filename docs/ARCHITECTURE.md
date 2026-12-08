# Architecture

Status markers: **[built]** is in the code, **[tested]** is covered by automated tests, **[planned]** is not built yet.

## Layout
```
/            frontend SPA (Vite, React, TS, Tailwind)     src/
/server      API (Fastify, TS, Drizzle, Postgres/PGlite)  server/src/
/docs        architecture, state, decisions
```

## Frontend
- **Routes:** `src/App.tsx`. Layouts: `src/layouts/*`. Pages: `src/pages/<area>/*`.
- **Design system:** `src/index.css` (tokens) and `src/components/ui/*`.
- **Data:** pages read from `src/data/*` (mock data). An API client in `src/lib/api.ts` replaces it area by area.
- **Voice:** Web Speech API in the live room (STT + TTS); falls back to text input.

## Backend (`server/`)
- **Server** [built] [tested]: Fastify 5, Zod-validated routes under `/api/v1`, CORS limited to the web origin (credentials on), cookies, `@fastify/helmet` headers, rate limiting (auth and AI routes), Fastify logger, and a central error handler that returns `{ error: { code, message } }`. Entry `server/src/index.ts`, app factory `server/src/app.ts`.
- **Modules** (`server/src/modules/*`) [built] [tested]: `auth.ts` (auth + profile), `resume/` (extract, parse, ATS, routes), `jd.ts`, `interview.ts`, `report/` (evaluate, routes incl. learning and progress), `account.ts` (billing, privacy, admin).
- **Entitlements** [built] [tested]: `server/src/domain/plans.ts` and `rubric.ts` are ported from `src/data/*` and are the server source of truth; checks in `server/src/lib/entitlements.ts`.
- **Database** [built] [tested]: Drizzle schema in `server/src/db/schema.ts`; SQL migrations in `server/drizzle/` (drizzle-kit), applied on startup. Postgres via `DATABASE_URL`, else PGlite at `server/.data/pg` (in-memory in tests). 43 curated questions seeded (`server/src/db/seed.ts`).
- **AI** [built]: `server/src/ai/*` holds the `LLMProvider` interface, an OpenAI-compatible provider (Groq default, OpenRouter, Gemini, Ollama) [tested with mocked fetch; live Groq smoke run once], the Anthropic provider [unverified], prompts, Zod output schemas, FTS retrieval [tested], and usage/cost recording [tested].
- **Speech** [planned]: `server/src/speech/stt.ts` is an interface stub for Groq Whisper; browser Web Speech stays the default.
- **Storage** [built] [tested]: `server/src/storage/*`, `Storage` interface with a local private-disk driver (and an in-memory driver for tests); S3 driver [planned].
- **Payments** [planned]: `PaymentProvider` interface in `server/src/billing/payment.ts`; Razorpay (test mode) not integrated, checkout returns `501`.

### Core tables [built]
users, sessions, profiles, subscriptions, resumes (versions, parsed JSON, ATS result), job_descriptions (parsed requirements), jd_matches, interviews (config, status, usage flag, active seconds), interview_turns (question, answer transcript, follow-up reason, bank question id), reports (dimension scores, verified evidence quotes, missing concepts), knowledge_gaps, learning_tasks, reassessments, usage_events, ai_usage_events, questions (bank, review status), audit_log.

### Interview engine [built] [tested with a fake provider]
1. **Plan.** `POST /interviews/:id/start`: the LLM gets resume, JD, target role, focus areas, weak areas (open `knowledge_gaps`) and FTS-retrieved bank items, and returns a plan plus the first question.
2. **Ask and answer.** `POST /interviews/:id/answer`: the answer is persisted first, then the LLM returns the next question (fresh or follow-up, with a reason) or `done`. Bank ids it returns are kept only if they were in the retrieved set. Pause/resume and `GET /interviews/:id` support recovery.
3. **Evaluate.** `POST /interviews/:id/finish`: the LLM scores each rubric dimension with turn-id + quote claims. The server keeps a claim only if its quote is a substring of that turn's answer (normalised for case, whitespace and typographic quotes, 12+ chars); a dimension with no surviving evidence is unassessed. The overall score is computed in code from the rubric weights.
4. **Close gaps.** Missing concepts become `knowledge_gaps`, each with two `learning_tasks`. `POST /reports/:id/reassess` creates a free 8-minute, 3-question session focused on open gaps that excludes every bank question id already asked to the user; finishing it closes gaps not raised again.

### API reference (`/api/v1`, plus `GET /health`)
| Area | Endpoints |
|---|---|
| Health | `GET /health`, `GET /api/v1/health` |
| Auth | `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/password`, `GET /auth/sessions`, `DELETE /auth/sessions/:id` |
| Profile | `GET /profile`, `PATCH /profile` |
| Resume | `POST /resumes` (multipart `file`, optional `name`), `GET /resumes`, `GET /resumes/:id`, `GET /resumes/:id/file`, `GET /resumes/:id/ats`, `PATCH /resumes/:id` (`name`, `isActive`), `DELETE /resumes/:id` |
| JD | `POST /jd`, `GET /jd`, `GET /jd/:id`, `DELETE /jd/:id`, `POST /jd/:id/match` (`resumeId`) |
| Interviews | `POST /interviews`, `GET /interviews`, `GET /interviews/:id`, `POST /interviews/:id/start`*, `POST /interviews/:id/answer`*, `POST /interviews/:id/pause`, `POST /interviews/:id/resume`, `POST /interviews/:id/abandon`, `POST /interviews/:id/finish`* |
| Reports and learning | `GET /reports/:id`, `POST /reports/:id/reassess`, `GET /learning/gaps`, `GET /learning/tasks`, `PATCH /learning/tasks/:id` |
| Progress | `GET /progress`, `GET /progress/history` |
| Billing | `GET /billing/plans`, `GET /billing/usage`, `POST /billing/checkout` (501), `POST /billing/webhook` (501) |
| Privacy | `GET /privacy/export`, `DELETE /privacy/resumes`, `DELETE /privacy/transcripts`, `DELETE /privacy/account` |
| Admin | `GET/POST /admin/questions`, `PATCH/DELETE /admin/questions/:id`, `PATCH /admin/users/:id` (role, tier), `GET /admin/ai-usage/summary` |
| Resume Defense | `GET /defense/claims` (claims for the active resume, extracted on first call; status summary), `POST /defense/interviews` (`claimIds` 1-8, `mode`, `durationMinutes`; creates a `Resume Defense` interview). Free plan: `402 resume_defense_locked` |
| Admin console | `GET /admin/overview`, `GET /admin/users?q=`, `GET /admin/users/:id` (plan and usage, no transcripts), `POST /admin/questions/:id/review` (`status`, `comment`; allowed transitions only, else 409), `GET /admin/questions/:id/reviews`, `GET /admin/rubrics`, `GET /admin/content` (library articles, read-only), `GET /admin/ai-usage?days=` (tokens, cost per call/feature/day, p50/p95 latency, error rate). All `403` without role admin |
| Practice | `GET /questions` (`subject`, `difficulty`, `type`, `status`=new/attempted/weak/bookmarked, `q` full-text, `gaps=true`; returns subjects and the user's attempted/weak counts), `GET /questions/recommended` (matches open `knowledge_gaps`), `GET /questions/:idOrSlug` (outline, coding problem, the user's last 10 attempts), `POST /questions/:key/attempts` (`answer`, optional `language`), `POST /questions/:key/attempts/:attemptId/feedback`* |
| Library | `GET /library/articles` (`subject`, `q` full-text; plus external references), `GET /library/articles/:slug` (404 if unknown; related questions, helpful count, the user's vote, bookmark id), `POST /library/articles/:slug/feedback` (`helpful`, one vote per user) |
| Notifications | `GET /notifications` (`unread=true`, `limit`), `GET /notifications/unread-count`, `POST /notifications/:id/read`, `POST /notifications/read-all` |
| Bookmarks | `GET /bookmarks` (`kind`), `POST /bookmarks` (`kind` question/article/turn, `targetId`, optional `note`; upsert), `DELETE /bookmarks/:id` |
| Test only | `POST /dev/plan` (`tier`): exists only when `TEST_GRANTS=1` and `NODE_ENV` is not production; used by e2e |

\* AI endpoints: `503 ai_not_configured` when the chosen provider needs a key and has none; `503 ai_unreachable` when it cannot be reached.

### Resume Defense [built] [tested with a fake provider; e2e with Groq]
- **Tables** (`server/src/db/schema-defense.ts`, migration `0002_defense_admin`): `resume_claims` (resume version, section, project, text, status, angles, evidence quote + turn id, last assessed), `defense_interviews` (interview → selected claim ids), `question_reviews` (admin status changes with comments).
- **Extraction** (`server/src/modules/defense.ts`): deterministic. Project and experience bullets that start with an action verb and have 5+ words, or state a number. Non-bullet lines become the project/role heading. No LLM refinement yet.
- **Questions:** the interview context gets a `<claims>` block with angles already covered; the interviewer must target those claims, probe uncovered angles and follow up on shallow answers.
- **Assessment:** after the report is created, a `defense_evaluate` LLM call returns per-claim status, angles and evidence. Evidence is kept only if it passes the same quote verification as reports; a claim without verified evidence cannot be `demonstrated` (downgraded to `partial`). Angles accumulate across sessions. A failure here is logged and does not lose the report. Deleting transcripts clears claim quotes.

### Practice, library, notifications, bookmarks [built] [tested; e2e with Groq]
- **Tables** (`server/src/db/schema-content.ts`, migration `0001_content`): `question_meta` (1:1 with `questions`: slug, title, practice subject and type, companies, tags, outline, coding problem JSON), `question_attempts`, `articles` (full bodies, GIN full-text index), `library_refs`, `article_feedback` (unique per user and article), `notifications`, `bookmarks` (polymorphic `kind` + `target_id`, unique per user).
- **Seed** (`server/src/seed/content*.ts`, idempotent on startup): 27 practice questions from `src/data/practice.ts` inserted as approved bank questions plus metadata (so interviews can retrieve them too), the LRU cache and `idx-orders` coding problems, 15 library notes with full bodies and 10 external references. Core bank questions without metadata still list, with a derived subject and type.
- **Status per user:** new (no attempts), attempted, weak (latest AI-reviewed score below 50), bookmarked. "In your gaps" is a full-text match against the user's open knowledge gaps.
- **Practice feedback:** attempts are saved first; feedback is a separate call (`practice_feedback` or `code_review` task, Zod-validated JSON), so a `503` leaves the attempt saved. No code runs on the server. The workspace runs JavaScript sample cases in a browser Web Worker (2 s limit); other languages and SQL are only reviewed by the LLM.
- **Notifications:** `notify(db, userId, type, title, body, link)` in `server/src/modules/notifications.ts` (never throws). Emitted on report completion (`report_ready`, plus `learning_tasks` when gaps create learning tasks and a reassessment becomes available) and on resume upload (`resume_parsed`). The top bar polls `GET /notifications/unread-count` (route change, 60 s, and after mark-read).
- **Bookmarks:** targets are checked on create (questions must be approved; turns must belong to one of the user's interviews). The list resolves titles and links. The real report page (`ApiReport.tsx`) has a bookmark toggle per answer; the public sample report has none.

## Security
- **Passwords and sessions** [built] [tested]: argon2id passwords; hashed session tokens; httpOnly, SameSite=Lax cookies; Bearer tokens for mobile.
- **Ownership** [built] [tested]: a per-user check on every resource query.
- **Uploads** [built] [tested]: magic-byte type and size limits (PDF/DOCX/TXT, 2 MB); stored outside the web root.
- **Rate limits** [built] [tested for login]: on auth and AI endpoints.
- **Secrets** [built]: only in env (`.env.example`).
- **Data deletion** [built] [tested]: endpoints that delete user data and an account.

## Deployment (target)
- **Frontend:** static build on any CDN (Vercel, Netlify or Cloudflare Pages).
- **API:** a Node container (Render, Fly.io or Railway).
- **Database:** managed Postgres.
- **Files:** S3-compatible storage.

None of this is deployed yet.
