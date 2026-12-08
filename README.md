# Mocklingo

AI mock interviews for students and freshers: spoken or typed interviews built from your resume and a job description, reports whose scores cite quotes from your own answers, and a learning plan from the gaps.

- Frontend: React 18 + TypeScript + Vite + Tailwind v4 (`src/`)
- API: Fastify 5 + Drizzle + Postgres/PGlite (`server/`), mounted at `/api/v1`
- Docs: `docs/ARCHITECTURE.md` (API reference), `docs/PROJECT_STATE.md`, `docs/DECISIONS.md`

## Prerequisites
- Node.js 20+ and npm
- Google Chrome (voice answers use the Web Speech API; the e2e tests run in Chrome)
- One free LLM provider: a Groq API key (console.groq.com), or Ollama running locally
- Optional: Postgres 15+ (otherwise embedded PGlite is used, stored in `server/.data/pg`)

## Setup
```bash
npm install
npm --prefix server install
cp server/.env.example server/.env   # then set LLM_PROVIDER / LLM_API_KEY
```

### Environment (`server/.env`)
| Variable | Default | Notes |
|---|---|---|
| `LLM_PROVIDER` | `groq` | `groq`, `ollama`, `openrouter`, `gemini`, `anthropic` |
| `LLM_API_KEY` | none | Required for Groq/OpenRouter/Gemini/Anthropic. Without it, AI endpoints return `503 ai_not_configured` and the UI says so. |
| `LLM_MODEL`, `LLM_BASE_URL` | per provider | Groq default model `openai/gpt-oss-120b` |
| `DATABASE_URL` | unset | Postgres URL; unset uses PGlite |
| `WEB_ORIGIN` | `http://localhost:5173` | CORS origin of the web app |
| `ADMIN_EMAILS` | empty | Comma-separated emails that get the admin role, applied at signup and on every login (password or Google); never demotes |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | unset | Enables "Continue with Google". Unset hides the button |
| `GOOGLE_REDIRECT_URI` | `http://localhost:8787/api/v1/auth/google/callback` | Must match the URI registered in Google Cloud |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | unset / `587` | Optional. Without `SMTP_HOST`, emails are logged (see Auth) |
| `PORT` | `8787` | API port |

Free providers:
- **Groq** (recommended): free tier, fast. `LLM_PROVIDER=groq`, `LLM_API_KEY=gsk_...`
- **Ollama** (fully local, no key): `ollama pull llama3.1:8b`, then `LLM_PROVIDER=ollama`. If Ollama is not running, AI endpoints return `503 ai_unreachable`.

Frontend env (optional): `VITE_API_BASE` (default `/api/v1`). In dev, Vite proxies `/api` to `http://localhost:8787` (override with `API_TARGET`), so the session cookie is same-origin.

## Run
```bash
npm run dev:all        # API on :8787 and web on :5173 together (Ctrl+C stops both)
```
Or in two terminals:
```bash
cd server && npm run dev    # terminal 1: API
npm run dev                 # terminal 2: web, http://localhost:5173
```
The public demo (marketing pages and `/sample-report`) uses mock data and needs no login. Everything under `/app`, `/onboarding` and the interview room needs an account; `/admin` needs the admin role.

## Auth
- Email + password (argon2id). Sessions are random opaque tokens stored hashed; sent as the httpOnly `ml_session` cookie or `Authorization: Bearer`. Policy: 8+ characters, not equal to the email.
- **Google sign-in** (free): OAuth 2.0 authorization code with PKCE, `state` and `nonce` (`/api/v1/auth/google/start?next=/app/...` → Google → `/api/v1/auth/google/callback`). The callback exchanges the code, checks the ID token via Google's `tokeninfo` endpoint (aud, iss, exp, nonce, `email_verified`), links to an existing account with the same email or creates one (new users go to `/onboarding`), and redirects to `WEB_ORIGIN` + `next` (relative paths only). Errors go to `/login?error=...` with a readable message.
  Google Cloud Console → APIs & Services → Credentials → *Create OAuth client ID* (Web application):
  - Authorised JavaScript origin: `http://localhost:5173`
  - Authorised redirect URI: `http://localhost:8787/api/v1/auth/google/callback`
  - OAuth consent screen: "External", add your Google account as a test user while the app is in testing mode.
- **Forgot / reset password**: `/forgot-password` always answers "If an account exists, we've sent a link" (no user enumeration, rate limited). Links are single-use, stored hashed, expire after 30 minutes; a reset signs out every device.
- **Email verification**: a link is sent at signup; unverified users can use the app and see a small banner with "Resend". Google accounts are verified automatically.
- **Mail**: with `SMTP_HOST` set, mail goes through any SMTP server (free: Gmail with an [app password](https://myaccount.google.com/apppasswords), `smtp.gmail.com:587`). Without it, the dev console mailer prints each email (with its link) to the API log and, in development, appends it to `server/.data/dev-mail.log` (gitignored; the Playwright auth test reads reset links from there).
- Settings → Account: change password, list signed-in devices, sign out one or all other devices.

## Tests
```bash
npm run typecheck          # frontend types
npm run build              # production build to dist/
npm --prefix server test   # API tests (Vitest, in-memory PGlite, fake AI provider)
npx playwright install chrome   # once, if Chrome is not installed
npm run test:e2e           # Playwright, real API + real LLM provider
```
`e2e/auth.spec.ts` covers signup → logout → forgot → reset (link read from the dev mail log) → login, the wrong-password error and the Google redirect URL. It does not complete a real Google consent screen. `test:e2e` starts the API and Vite if they are not already running (it reuses running ones). The journey test signs up a fresh user, completes onboarding, uploads `e2e/fixtures/resume.txt`, adds a JD, runs the match, does a text-mode interview with two answers and checks the report. It calls the configured LLM (about 4 calls), so it needs a working key and takes under a minute with Groq.

## Deployment outline (not deployed yet)
1. **Database:** managed Postgres (Neon, Supabase, RDS). Set `DATABASE_URL`; migrations run on API start.
2. **API:** build the `server/` Node app into a container (Render, Fly.io, Railway). Set `NODE_ENV=production` (secure cookies), `WEB_ORIGIN`, LLM vars, `ADMIN_EMAILS`. Uploads use local disk today; mount a persistent volume or add the planned S3 driver.
3. **Web:** `npm run build` and serve `dist/` from a CDN (Vercel, Netlify, Cloudflare Pages) with SPA fallback to `index.html`. Either proxy `/api/*` to the API on the same domain (keeps cookies first-party, recommended) or set `VITE_API_BASE` to the API URL and use a shared parent domain.
4. HTTPS everywhere; keep keys only in the host's secret store.

## Feature status
Implemented = in the code. Tested = covered by automated tests (API tests and/or e2e). Unverified = built but not run end to end. Blocked = needs an external account or key.

| Feature | Status | Notes |
|---|---|---|
| Signup, login, logout, route guard (`/app` → `/login?next=`) | Implemented, tested (e2e + API) | |
| Admin-only routes | Implemented, unverified in UI | API role checks tested |
| Forgot password | Blocked | No email provider; page says "not available yet" |
| Google sign-in | Blocked | Needs OAuth client; button removed |
| Onboarding (profile, resume upload, JD) | Implemented, tested (e2e) | |
| Resume Studio (upload, versions, parsed, ATS, keywords) | Implemented, tested (API; e2e checks ATS view) | |
| JD create, list, match detail | Implemented, tested (e2e + API) | |
| Interview setup, plan limits (402), AI not configured (503) | Implemented; limits tested in API | 402/503 UI messages not covered by e2e |
| Live room, text answers | Implemented, tested (e2e, real Groq) | |
| Live room, voice (speechSynthesis + SpeechRecognition) | Implemented, unverified | Needs Chrome and a mic; manual check only |
| Pause / resume / end | Implemented; end tested (e2e) | pause/resume API tested, UI not |
| Report (overall, summary, per-answer feedback, missing concepts) | Implemented, tested (e2e, basic report) | |
| Report dimensions + evidence quotes (full report) | Implemented, unverified in UI | Pro/Placement Pass only; API tested |
| Reassessment | Implemented, unverified in UI | Pro only; API tested with fake provider |
| Dashboard, history, progress, learning plan | Implemented, partly tested (history in e2e) | Empty states for new users |
| Settings: profile, password, sessions, preferences | Implemented, unverified in UI | API tested |
| Privacy: export, delete resumes/transcripts, delete account | Implemented, unverified in UI | API tested |
| Billing: plans and usage | Implemented, unverified in UI | |
| Checkout | Blocked | API returns 501; UI shows "Payments aren't enabled yet" |
| Admin question review | Implemented, unverified in UI | API tested |
| Admin overview, rubrics, content, users, AI usage pages | Demo data | Not wired (only some endpoints exist) |
| Question bank, coding workspace, library, bookmarks, notifications, topic pages | Demo data | No API yet |
| Server-side STT (Groq Whisper), S3 storage, Razorpay | Blocked / planned | |
