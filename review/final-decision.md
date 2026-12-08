# Mocklingo: final QA decision

_8 Dec 2026, independent QA lead. No source code was edited. Screenshots are in `review/screens/qa/`._

## Verdict: ADOPT WITH CONDITIONS

The core product works for real: signup, onboarding, resume parsing and ATS, JD match, a text interview with genuine follow-ups, and a report whose quotes are the user's own words. The backend security basics hold up. It cannot launch as the public website while several signed-in pages show made-up personal data as if it were the user's own (blocker B1).

| Area | Score /10 | Why |
|---|---|---|
| Design | 7.5 | Restrained, consistent tokens and typography, hairlines, no gradients or purple, mono numbers. The landing page follows DESIGN.md. Mobile report works. Small inconsistencies remain (see minor issues). |
| Functionality | 7 | The main loop works end to end with Groq. Question bank, library, bookmarks, notifications, topics, coding and admin pages are not wired to the API. |
| Reliability | 7 | 36/36 API tests, typecheck, build and 3/3 e2e pass. My manual run passed first time. Usage counters disagree between screens. |
| Security | 8 | Every check below passed. Not yet checked: the production cookie `Secure` flag, which depends on `NODE_ENV`. |
| Honesty | 5.5 | README and PROJECT_STATE are accurate, and they say openly that some pages use demo data. The app itself does not say so: a Free user is told their "Placement Pass ends on 13 Dec 2026" and that they have "15 of 26 attempted". |

## What passed
- **Automated:** `server npm test` 36/36. `npm run typecheck` clean. `npm run build` OK. `npx playwright test` 3/3 in 36 s (real Groq).
- **Manual journey (Chrome, desktop):** signup → onboarding → realistic .txt resume upload → JD (Zeta, Kafka/K8s/AWS) → match 56% with quoted resume evidence and correct "missing" for Kafka, AWS and system design → Resume Studio ATS 90 with per-check detail → text interview.
- **Interviewer behaviour:** I gave three deliberately shallow answers. Q2 and Q3 were genuine follow-ups that pushed for "specific steps" and the "exact mechanism" for cache consistency.
- **Report (overall 15):** the summary and per-answer feedback are accurate. Every "You said" quote matches what I typed, word for word, and nothing is invented. Missing concepts become 4 learning gaps.
- **After the interview:** dashboard, history ("completed", 15), progress and the learning plan all reflect the session.
- **Settings:** export downloads a 20 KB JSON file. Deleting a resume works (`GET /resumes` returns `[]` afterwards). Logging out sends you to `/login`. `/app` then redirects to `/login?next=%2Fapp`, and `/auth/me` returns 401.
- **Mobile (390 px):** dashboard, report and Resume Studio render without overflow and the nav collapses to a menu.
- **Security (curl):**
  - Unauthenticated `/resumes`, `/interviews`, `/jd`, `/profile`, `/progress` and `/privacy/export` all return 401.
  - Another user's resume, its file and ATS, a DELETE on it, the interview, the interview's `/finish` and the report all return 404.
  - A text file renamed `.pdf` and an MZ executable renamed `.pdf` are rejected with 400 `unsupported_file`. A 4 MB upload returns 413.
  - Login is rate limited: 10 attempts give 401, then 429.
  - The cookie is `ml_session`, `HttpOnly; SameSite=Lax`.
  - CSP, HSTS, nosniff, X-Frame-Options and `Referrer-Policy: no-referrer` are present.
  - For a foreign origin, no `Access-Control-Allow-Origin` is returned on GET or preflight.
  - No `gsk_` or API key strings in `dist/`. The only match is the error text "set LLM_API_KEY".
- **Docs honesty:** the README feature table and PROJECT_STATE match what I saw. Things marked "unverified" really are untested, and nothing claimed as tested failed.

## Defects

### Blocker
**B1. Made-up personal data shown to signed-in users as if it were theirs.**
- **Repro:** sign up as a new Free user, then open each page below.
- **What appears:**
  - `/app/notifications` (`src/data/account.ts`): "Your Placement Pass ends on 13 Dec 2026, 38 interviews left", "Report … Scored 63", "Resume v4 parsed: ATS score 78" and "readiness 56 → 59". The bell in the top bar implies these are real.
  - `/app/bookmarks`: 9 saved "report moments" with quotes the user never said.
  - `/app/practice`: "15 of 26 attempted · 3 weak" for a user who has attempted nothing.
  - `/app/library` and the topic pages: demo progress and content presented as checked by "our content team".
- **Why it blocks launch:** this is exactly what the product promises not to do ("nothing fabricated"). It also contradicts the user's real plan and real reports.
- **Fix:** either hide these routes and nav items for now, or show honest empty states with a visible "Preview, not your data" label. The question bank and library may keep static content, but must drop the per-user stats.

### Major
- **M1. Free users can see per-dimension scores on Progress.**
  - The report says per-dimension scores are Pro-only, but `/app/progress` shows a Free user all 10 dimension averages (Technical correctness 20, Communication clarity 30 …).
  - Either the plan gate leaks through `GET /progress` or the paywall copy is wrong. Files: `server/src/modules/report/*` (progress) and `src/pages/.../Progress`.
  - Repro: complete one Free interview, then open `/app/progress`.
- **M2. Usage counters disagree between screens.**
  - Right after the interview, the sidebar on the report page said "Free 2 of 3 left".
  - The dashboard then showed "Interviews this month 0/3" and the sidebar "3 of 3 left". Billing showed "0 / 3", and history shows "0 min · free".
  - The rule that short sessions don't count may be intended, but the user is never told, and the sidebar changes value between pages.
- **M3. Text-mode time is recorded as "0 min".**
  - A 3-answer session that took about 40 s of real time shows "0 min". This rounding feeds the usage rule above.
  - Check that `activeSeconds` is collected in text mode.

### Minor
- **m1. ATS scoring is generous.** An 88-word resume with no LinkedIn or GitHub link scores 90/100, and Keywords shows 26/26 even though role keyword coverage is 54% (`server/src/domain` ATS scoring).
- **m2. The interview stayed on one topic.** All 3 questions were about Redis cache consistency and none probed the other JD skills (Kafka, Kubernetes) in a short session. This may be acceptable, but breadth is thin.
- **m3. Reassessment may be offered to Free users.** "Reassess my gaps" appears on Free reports, but README says reassessment is Pro-only. Not clicked, so whether the gate works is unverified.
- **m4. "Unlocked" is used in notification copy.** "unlock" is on the DESIGN.md banned-words list (`src/data/account.ts:162`, `:74`). It only appears in demo data.
- **m5. Dead files remain.** These components are unused: `src/components/settings/{ProfileAccount,Preferences,Privacy,Billing}.tsx` and `src/pages/defense/ResumeDefense.tsx`.
- **m6. Some app paths not checked by me.** Unverified: voice mode with a mic, pause/resume in the UI, the Pro report with evidence quotes, and the admin pages. The docs are honest that these are untested.

## Conditions for adoption
1. Fix B1. No demo data may appear as user data on any signed-in route, including the notifications bell.
2. Fix M1 and M2. Plan gates and usage numbers must agree with the paywall copy, and the short-session rule must be explained where the counter is shown.
3. Before launch:
   - Run once with `NODE_ENV=production` and confirm the cookie has `Secure`.
   - Run against real Postgres (`DATABASE_URL`).
   - Replace local-disk uploads with persistent storage.
4. Manually verify voice mode in Chrome with a mic, and the Pro report's dimension quotes, then update the README table.
