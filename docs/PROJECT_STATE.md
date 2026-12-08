# Project state

_Last updated: 8 Dec 2026_

## Done
- **Frontend UI, all 38 routes, mock data.**
  - Marketing: landing, pricing, terms/privacy (placeholders), sample report.
  - Auth and onboarding.
  - Dashboard, interview history, setup, device check and consent, live voice room (scripted), report.
  - Resume Defense, learning plan, topic pages, progress.
  - Resume studio, JD analyser/match, question bank, coding workspace, library.
  - Settings (profile, privacy, recordings, billing), notifications, bookmarks.
  - Admin: overview, question review, rubrics, content, users, AI usage/cost.
- Design system: `src/index.css` tokens, `src/components/ui/*`. Brief and anti-"AI-look" rules in `DESIGN.md`.
- Canonical data sources: `src/data/plans.ts` (tiers, limits, policy), `src/data/rubric.ts` (dimensions, weights), `src/data/user.ts`.
- **Two independent reviews, 6/10 each:** `review/design-review.md` and `review/ai-tells-audit.md`.

## Backend (`server/`, 7 Dec 2026)
See `docs/ARCHITECTURE.md` (API reference) and `server/README.md`.
- **Implemented:** auth (argon2id, hashed opaque sessions, cookie + Bearer, session list/revoke, password change, login/signup rate limit), profile, resume upload (PDF/DOCX/TXT, 2 MB, magic bytes) with deterministic parsing, ATS score and role keyword coverage, resume versions, JD extraction and resume match, interviews with plan entitlements and usage rules, AI turn loop, evaluation with server-side quote verification and code-computed overall score, knowledge gaps, learning tasks, reassessment, progress, billing plans/usage, privacy export and deletion (14-day grace + purge job), admin question review and AI usage/cost summary, health, CORS, security headers. 43 curated bank questions seeded; Postgres FTS retrieval.
- **Tested (`cd server && npm test`, 36 tests passing):** auth flow incl. bad password, rate limit and session revoke; ownership isolation (resume, JD, interview, sessions); resume TXT, generated DOCX and generated PDF parsing + ATS; upload type and size rejection; JD extraction + match; Free limits (4th interview 402, video, Resume Defense, minutes, resume analyses, JD matches, reassessment); short sessions not counted; quote verification + overall score (unit); AI 503 without key; full interview loop, report, gaps, reassessment exclusion with a fake provider; OpenAI-compatible provider (mocked fetch: JSON mode, retry, unreachable); privacy; admin; billing 501.
- **Verified live once (manual, `server/test/live-smoke.ts`):** Groq via the OpenAI-compatible provider, model `openai/gpt-oss-120b`: start, one answer, finish and evaluation all succeeded. The coordinator-specified default `llama-3.3-70b-versatile` is no longer offered by Groq (404), so the default was changed.
- **Unverified:** Anthropic provider (never called, no key), OpenRouter, Gemini and Ollama providers (same code path as Groq but not run live), real Postgres via `DATABASE_URL` (only PGlite was run), evaluation quality from free models.
- **Planned or blocked:** Razorpay test-mode checkout and webhook (returns 501), S3 storage driver, Groq Whisper STT (interface stub only), Google OAuth, interview packs, retention-based auto-deletion of transcripts.

## Frontend wired to the API (8 Dec 2026)
- **Plumbing:** `src/lib/api.ts` (typed fetch client, `credentials: 'include'`, `ApiError{status,code,message}`, friendly 402/501/503 messages), `src/lib/auth.tsx` (`AuthProvider`, `useAuth`, `RequireAuth`, `?next=` redirect), `src/lib/useApi.ts`. Vite proxies `/api` → `:8787` (same-origin cookies). `npm run dev:all` runs both (`scripts/dev-all.mjs`, no extra deps).
- **Guarded routes:** `/app/*`, `/onboarding`, `/app/interviews/check|live` need a session; `/admin/*` needs role admin. Marketing pages and `/sample-report` stay public on mock data.
- **Wired to real data:** login, signup, logout (top-bar menu), onboarding (profile, optional resume upload, optional JD → job page), Resume Studio (upload, versions, set active, delete, download, parsed view, ATS checks, keyword coverage), jobs (create from text, list, detail, match against a chosen resume, delete), interview setup (types, difficulty, length capped by plan, voice/text, JD/resume, focus areas; 402 and 503 shown clearly), live room (start, speechSynthesis questions, Chrome SpeechRecognition with an always-available text box, pause/resume, end → report; abandon when nothing answered), report (`/app/interviews/:id/report`, calls `/finish` with a "generating" state; overall, summary, per-answer feedback, dimension scores with quotes when the plan gives a full report, missing concepts, reassess button), dashboard, interview history, progress, learning plan (gaps; tasks show the Pro gate on Free), settings (profile, password, sessions, interview/privacy preferences, export, delete resumes/transcripts, delete account, plans/usage, checkout → "Payments aren't enabled yet"), admin question review. Sidebar plan meter and top-bar identity use the real user; `src/data/user.ts` is no longer used on authenticated screens.
- **Removed:** Google sign-in buttons (no OAuth). Forgot password shows "not available yet" (no endpoint). `/app/defense` redirects to setup with type Resume Defense.
- **Still demo data inside the app (no API):** question bank, coding workspace, library, bookmarks, notifications, topic detail, device check summary, admin overview/rubrics/content/users/usage pages. The old settings components in `src/components/settings/{ProfileAccount,Preferences,Privacy,Billing}.tsx` and `src/pages/defense/ResumeDefense.tsx` are unused.
- **Tested:** `e2e/journey.spec.ts` (Playwright, Chrome, real Groq): unauthenticated `/app` → `/login?next=`; `/sample-report` public; signup → onboarding → upload `e2e/fixtures/resume.txt` → JD → match → Resume Studio ATS → text interview → 2 answers → end → report renders → history shows completed. `npm run typecheck`, `npm run build`, server tests pass.
- **Unverified (manual only or not run):** voice capture and TTS in a real browser with a mic, pause/resume in the UI, full (Pro) report rendering with dimensions and quotes, reassessment from the UI, settings/privacy/billing actions in the UI, admin pages in the UI, 402/503 messages in the UI.

## In progress or pending
- **Review fix pass:** paused partway; each area is partly done. Remaining items are in the two review files.

## Blocked or needs input
- **AI provider key:** a free Groq key (`LLM_API_KEY`) or a local Ollama is needed for live question generation and evaluation; Anthropic is optional.
- **Payments:** Razorpay test-mode keys are needed before checkout can be built.
- **Google OAuth:** a client ID is needed.
- **Hosting:** production Postgres and hosting accounts.

## How to run
See `README.md`.

## Auth (8 Dec 2026)
- Done: Google sign-in (OAuth code + PKCE + state + nonce, ID token checked via Google `tokeninfo`, account linking by verified email, `oauth_accounts` table), `GET /auth/providers` (button hidden without Google env), forgot/reset password (`/auth/forgot`, `/auth/reset`; hashed single-use 30-min tokens in `auth_tokens`, no enumeration, rate limited, reset revokes all sessions), email verification (`GET /auth/verify`, `POST /auth/verify/resend`, `email_verifications` table, app banner), `ADMIN_EMAILS` applied on every login, `POST /auth/sessions/revoke-all` + "Sign out of all other devices" in Settings → Account, password policy (8+, not the email).
- Mail: `server/src/mail` (SMTP via nodemailer when `SMTP_HOST` is set; otherwise console + `server/.data/dev-mail.log` in development).
- Frontend: Login (Google, `?error=`, `?next=`, 429 message), Signup (live rules, terms, Google), Forgot, `/reset-password`, `/verify-email`.
- Tests: `server/test/auth-flows.test.ts` (reset, verification, admin on login, OAuth with mocked Google endpoints, open redirect), `e2e/auth.spec.ts`.
- Not verified by automation: a real Google consent round trip (needs a human Google login). Real SMTP delivery not tested (no SMTP configured).
- Migration: `server/drizzle/0003_auth.sql`.

## Resume Defense and admin console (8 Dec 2026)
- **Built:** `/app/defense` on real data: claims from the active resume grouped by project, status counts, filter, per-claim angle checklist and verified evidence quote, select up to 8 claims → "Defend these claims" (voice/text) → device check → live room → report; claim statuses update after the report. Free plan sees a locked state saying upgrades aren't available yet (payments not enabled). Empty state without a resume.
- **Admin pages on real data** (mock data removed): overview (users, signups 7d, interviews per day, reports, AI failures 30d, review queue), users (search, detail with plan/usage, no transcripts), question review (draft/in review/approved/retired with required comment and history), rubrics (read-only from the server rubric), learning content (library articles, read-only), AI usage (tokens, cost per call/feature/day, p50/p95 latency, error rate, recent calls).
- **Tested:** `server/test/defense.test.ts` (extraction on the fixture resume, verbatim-quote filtering and downgrade, Free 402, targeted prompts, status update end to end with a fake provider), `server/test/admin.test.ts` (403 for normal users, overview counts, users, review workflow, rubrics, usage summary math). `e2e/defense.spec.ts` (real Groq): upload → claims → Free locked → test grant to Pro → defend 1 claim in Text mode → end → claim leaves "Not yet asked".
- **E2E note:** the Pro grant needs `TEST_GRANTS=1` on the API (set by `playwright.config.ts`). A dev API already running on 8787 without it is reused, so run an isolated stack: `PW_API_PORT=8797 PW_WEB_PORT=5183 npx playwright test` (own PGlite dir `server/.data/pg-e2e`).
- **Not built:** LLM refinement of extracted claims (extraction is deterministic only), editing rubrics or content from admin, claim history across resume versions (new versions get fresh claims).

## Practice, library, notifications, bookmarks (8 Dec 2026)
- **Done:** question bank on the API with filters, full-text search, per-user status and "recommended for your gaps"; typed answers saved with optional AI feedback (503 keeps the attempt); LRU cache and SQL index workspaces with honest Run (JavaScript sample cases in the browser only) and Submit (saved + AI review). Library list/search/article from the database with all 15 notes in full and stored "was this helpful" votes. Notifications table and `notify()` emitted on report ready, learning tasks/reassessment, and resume parsed; notifications page and top-bar unread dot. Polymorphic bookmarks (question, article, report answer) with notes. New users see zero notifications, bookmarks and attempts.
- **Tests:** `server/test/content.test.ts` (10 tests incl. ownership isolation and notification emission with the fake provider); `e2e/content.spec.ts` (empty state for a new user, bank filter → bookmark → bookmarks page, article helpful, notification after a report).
- **Pending:** answering aloud in the bank (removed until it records real audio); company-type filter is client-side; the command palette (`src/components/search/CommandPalette.tsx`) still searches the static `src/data` lists; no email delivery for notifications.


## QA defects (review/final-decision.md), 8 Dec 2026
- **M1 fixed:** `GET /progress` returns `competencies: {}` and `dimensionsLocked: true` when the plan's report is `basic`; reports were already shaped server-side. Progress and the report page show "Dimension scores are part of Pro. Upgrades aren't available yet."
- **M2 fixed:** `GET /billing/usage` (now also returns `rules`) is the only source for counts, through `src/lib/usage.tsx` (`useUsage` refetches on navigation). Sidebar meter, dashboard, setup, billing and history explain the rule: a running interview holds a slot, sessions under 5 minutes don't count, reassessments are free. Remaining `src/data/user.ts` readers are the dead `src/components/settings/*` files only (m5).
- **M3 fixed:** text-mode `activeSeconds` is taken from turn timestamps (first question asked to last answer, capped by the paused-aware clock) in `endInterview`, so the short-session rule uses it. `fmtMins` shows "under 1 min" for under 60 s.
- **m1 fixed:** ATS adds separate LinkedIn and GitHub/portfolio checks, a heavier length check, a score multiplier for resumes under 250 words, and Keywords credit proportional to role keyword coverage. Tests: `server/test/ats.test.ts` with `fixtures/resume-short.txt`.
- **m2 fixed:** prompts require plans to spread across the JD's required skills; `outlineStatus()` tracks covered topics and caps follow-ups at 2 per topic, and the server retries the turn once if the model ignores the cap. Tests: `server/test/breadth.test.ts` (fake provider).
- **m3 fixed:** reassessment on Free returns 402 `reassessment_locked`; the report page hides "Reassess my gaps" on the basic report.
- **B1 (learn, dashboard) fixed:** `/app/learn/:topic` uses `GET /learning/topics/:slug` (the user's own gaps, the question each came from, and tasks on Pro); unknown topics show a not-found state. Dashboard and learning plan were already API-only. `src/data/learn.ts` is no longer read by signed-in pages except type imports in unused learn components.
