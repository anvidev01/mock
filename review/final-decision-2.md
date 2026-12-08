# Mocklingo: final QA decision, round 2

_8 Dec 2026. New Free account, Chrome via Playwright, running dev servers. No source edits. Screenshots: `review/screens/qa2/`._

## Verdict: ADOPT WITH CONDITIONS

The signed-in product is now honest about user data and the core loop works. It should not go public until M4 to M7 are fixed, because public pages and settings promise things that do not exist.

| Area | Score /10 | Note |
|---|---|---|
| Design | 8 | Consistent; no horizontal overflow at 390 px on dashboard, report, question bank, resume, pricing. |
| Functionality | 8 | Main loop, question bank, bookmarks, notifications, search and auth work. |
| Reliability | 8 | No unexpected errors seen (402/404 responses were locked or missing items). |
| Security | 8 | Admin API 403 and `/admin` redirects; reset link works once; logout gives 401. |
| Honesty | 5 | Signed-in data is real; pricing, privacy and some settings copy is not. |

## Previous defects
| ID | Status |
|---|---|
| B1 demo data | **Fixed.** Empty states on a new account; later content matched the account's own actions. |
| M1 Free dimension scores | **Fixed** on report and progress (UI and API). The JSON data export still includes them (m7). |
| M2 usage counters | **Fixed.** Sidebar, dashboard, setup and billing agree, and the 5-minute rule is shown. |
| M3 "0 min" | **Fixed.** 21 s recorded, shown as "under 1 min". |
| m1 ATS generosity | **Fixed.** 43-word resume scores 40. |
| m2 interview breadth | **Not fixed for short sessions.** 10 minutes gave 3 near-identical Express questions; Kafka, Kubernetes, AWS never asked. The "max 2 follow-ups per topic" rule uses up all 3 questions (`server/src/ai/prompts.ts:25`). Longer sessions not checked. |
| m3 reassessment | **Fixed.** No button for Free; API returns 402. |
| m4 "unlock" copy | Demo notifications are gone from the app; source wording not checked. |
| m5 dead files | Not fixed (`src/components/settings/Privacy.tsx` still present). Others not checked. |

## New features
- **Pass:** question bank filters, AI review of a written attempt (off-topic answer scored 10 with accurate feedback), question and report-moment bookmarks, notifications after a report and "mark all read" (persists), Resume Defense locked state, admin 403, logout, wrong password, forgot and reset.
- **Persists after reload:** target role, graduation year, interview defaults, retention, training opt-in.
- **Billing "Choose":** correctly says payments are not enabled and nothing was charged.

## New defects
No blockers.

### Major
- **M4. Pricing sells what does not exist.** `/pricing` offers Razorpay payments, "Get Pro", "Buy the pass", "Buy" packs, GST invoices, refunds, cancellation in Billing, video interviews and recording with playback. Payments are not integrated, and no recording code (`MediaRecorder`) was found. "Get Pro" sends even a signed-in user to `/signup`. Files: `src/pages/marketing/Pricing.tsx`, `src/data/marketing.ts`.
- **M5. Privacy and terms describe missing controls.** Deleting a single session or recording from its report, share links and "Dispute a score" are not on the real report (only "Save moment"). They exist only in the sample report components. Files: `PrivacyPolicy.tsx`, `Terms.tsx`.
- **M6. Retention setting appears not to be enforced.** Settings > Privacy offers 7/30/90 days for transcripts and reports. The value is saved, but a code search found only an account-deletion purge (`server/src/index.ts`, `modules/account.ts`). Not tested over time.
- **M7. Every user is told their account is scheduled for deletion.** Open `/app/settings/privacy` on a new account: "Your account is scheduled for deletion. Signing in again before the date shown cancels it." No date, no request made. `src/pages/settings/Settings.tsx:170`.

### Minor
- **m6.** Pricing disagrees with the app: FAQ says leaving within 2 minutes is free and reassessments count (app and terms: 5 minutes, free); Free resume versions 1 (app: 2); question bank 50 (app showed 70).
- **m7.** Free data export contains per-dimension scores. Decide whether that is intended and word the paywall to match.
- **m8.** The notification says "Learning tasks are due and a reassessment is ready" to a Free user, for whom both are locked (`server/src/modules/notifications.ts` or its caller).
- **m9.** Library notes show "Last reviewed ... by R. Iyer", S. Menon and others from seed data. These look like placeholder names; confirm real reviewers or remove (`server/src/seed/content-articles.ts`).
- **m10.** Sessions under 5 minutes never use quota, so short interviews like the one tested can apparently be repeated without limit apart from the rate limit. Cost risk; repeat abuse not tested.

## Not checked
Voice mode with a mic, pause/resume, Pro report and Pro features, "Continue with Google", code submission, account deletion, export download in the UI, production cookie flags, real Postgres. Most screenshots were saved but not visually reviewed.

## Conditions before public launch
1. Fix M7.
2. Mark paid plans "coming soon" and remove claims for features that do not exist (M4, M5, m6).
3. Enforce retention or remove the setting (M6).
4. Still open from round 1: verify voice mode and the Pro report, `Secure` cookie in production, Postgres, persistent upload storage.
