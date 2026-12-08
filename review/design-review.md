# Mocklingo front end: design and front-end review

Reviewer role: senior product designer + front-end lead. Reviewed on 7 Dec 2026 against `DESIGN.md`, all 36 routes at 1440 desktop and 390 mobile (`review/screens/full/`), plus interaction tests in Chrome via Playwright on `http://localhost:5173`. No source files were changed.

---

## 1. Overall score and verdict

**Overall: 6.0 / 10**

The visual system is strong. The paper and ink palette, type scale, restrained use of the signal colour, and the copy (specific, Indian-campus context, no hype, no exclamation marks, grep-clean of banned words) are better than most products at this stage. The landing hero, the report page and the live-room keyboard model are the best work here. That quality hides a prototype that cannot be adopted as it stands. Every detail route ignores its URL parameter: every report is s-1107, every topic is DBMS indexing, every article is isolation levels, every code exercise is LRU cache, and every JD shows jd-1's data. Query-string intents (`?mode=reassess`, `?jd=`) are dropped, so the free "reassessment" uses up the user's last paid credit. The same session (s-1107) has two different sets of dimension scores, timestamps and questions on the landing page and on the report. The plan rules disagree across Pricing, Billing, Setup and the Free user's actual experience. The headline score does not match the admin rubric it says it uses. Recording is on by default on the device check, though four other pages promise it is off. Three of the core text and accent tokens fail WCAG AA contrast. On mobile, most data tables clip their key columns. In one case (Recordings) a user cannot delete their own recording on a phone. Fix the data layer and routing first. Most of the visual work only needs polish.

---

## 2. Route-by-route scores

| Route | Desktop | Mobile | Note |
|---|---|---|---|
| `/` Landing | 8 | 6 | Excellent hero and report excerpt. s-1107 numbers contradict the real report. Mobile: Defense claim spans break into orphan lines ("that"), and the coverage and compare tables clip columns. |
| `/pricing` | 7 | 5 | Clear tiers. Entitlements contradict Billing and the Free experience (40 vs 30/mo, packs "never expire" vs 90/180 days). Mobile compare table hides Pro/Pass columns with no scroll cue. |
| `/login` | 8 | 8 | Clean and calm. Nothing to fix beyond shared tokens. |
| `/signup` | 7 | 7 | Consent copy good. "Terms" link points to a missing `#terms` anchor. Right-panel background ends before the footer. |
| `/onboarding` | 8 | 7 | Six steps work and Finish is gated on consent. Finish is the only signal-filled primary button in the app. Ink-4 text fails contrast. |
| `/nope` (404) | 7 | 7 | Fine, on brand. |
| `/app` Dashboard | 7 | 6 | Good hierarchy. Readiness 61 vs landing 63. "1 JD saved" vs 3 in Jobs. Competency tones are absolute, not relative to the benchmark. Mobile ghost button misaligned. |
| `/app/interviews` History | 7 | 6 | "11 sessions, 386 min" header vs 12 rows that sum to about 260 min. Free sessions run 32 min, but the Free cap is 20. |
| `/app/interviews/new` Setup | 6 | 4 | Ignores `?mode`/`?jd`. Free duration lock only on 45 min. Voice+video allowed on Free. Mobile CTA sits about 3000px down and is not sticky. |
| `/app/interviews/check` Device check | 6 | 5 | Recording preselected to "full", against every other promise. "Deletion is immediate" contradicts three other policies. Disabled Start is a flat grey. Mobile says "pause with Space". |
| `/app/interviews/live` Live room | 6 | 4 | Keyboard model is good. Desktop stage is a large empty void, and the interviewer has no presence. Timer runs behind the End dialog. Mobile control bar covers the transcript. |
| `/app/interviews/:id/report` | 8 | 7 | Best page in the product. Ignores `:id`. Score does not reconcile with the rubric. "Previous 58" compares against Resume Defense. Free user sees the full report. |
| `/app/defense` Resume Defense | 7 | 6 | Strong concept. Evidence levels contradict landing. Notifications claim 3/7 demonstrated, but the page shows 2. |
| `/app/resume` | 7 | 5 | Accept/review flow works. Suggestion "originals" are not in the v4 resume. Mobile ATS factor bars and scores clipped. |
| `/app/jobs` | 7 | 3 | Mobile table squeezes Role into one-word lines, and Status/Added/Actions are off-screen. "Free keeps 5 JDs" vs pricing "1 JD match". |
| `/app/jobs/new` | 7 | 7 | Simple and fine. |
| `/app/jobs/jd-1` | 7 | 4 | Good skill-match table. Every other id renders jd-1 data under a different title. Mobile Interview/Status columns off-screen. |
| `/app/learn` Plan | 7 | 4 | Tasks tick, but the state is not shared with the dashboard. Mobile gaps table shows only a truncated "from s-1". Deadlock marked High at 62, which is above the bar. |
| `/app/learn/dbms-indexing` | 7 | 6 | Rich page. Every topic slug renders DBMS indexing. "49 on 6 Dec" vs 41/48 on the plan. Links to a library note that does not exist. |
| `/app/practice` Question bank | 6 | 4 | Difficulty uses status colours (green/amber/red). Mobile hides Level/Status, and the expanded answer panel overflows. |
| `/app/practice/code/lru-cache` | 7 | 5 | Solid workspace. Every exercise id opens LRU Java (SQL `idx-orders` too). Example line overflows. Page is 932px tall in a 900px viewport. |
| `/app/library` | 7 | 6 | Clean list. 15 notes vs 12 CMS items. Bookmarked items are missing from it. |
| `/app/library/isolation-levels` | 8 | 7 | Good reading layout. Every slug renders this article. |
| `/app/progress` | 6 | 4 | Activity data contradicts history. "No interview yet this week" despite two on 7 Dec. Mobile titles truncated ("Intervie... per ..."), and axis labels unreadable. |
| `/app/bookmarks` | 6 | 5 | Bookmarked question and timestamp do not match the report. Items not in bank/library. Mobile "Remove" wraps to an orphan. |
| `/app/notifications` | 6 | 5 | Nearly every message contradicts its source page (tasks, claims, minutes, dates). Mobile tab label clipped to read "Resume 8". |
| `/app/settings/profile` | 8 | 7 | Fine. |
| `/app/settings/billing` | 6 | 6 | Checkout dialog works but its label reads "Pro, yearly/year". Plan text contradicts Pricing. |
| `/app/settings/privacy` | 7 | 6 | Toggles and type-to-confirm delete work well. "14 days to change your mind" is a fourth deletion policy. JD count 4 vs 3. |
| `/app/settings/recordings` | 6 | 3 | Lists sessions that are not in history. On mobile, keep-for, play, download and delete are off-screen, so a user cannot delete a recording on a phone. |
| `/admin` | 6 | 5 | Numbers wrong: "62% of net revenue" exceeds 100% of MRR. Yearly MRR 4,487 vs 4,498. Review queue 47 vs 5. |
| `/admin/questions` | 7 | 5 | Approve flow works and counts update. Mobile hides columns. |
| `/admin/rubrics` | 5 | 4 | Desktop weights table clipped (HR/Behavioural cut). Dimension names differ from the report's. |
| `/admin/content` | 7 | 5 | Link checker says 6 broken but lists 5. Mobile title column wraps one word per line. |
| `/admin/users` | 7 | 5 | Pro user at 17/30 contradicts the 40/mo on pricing. Mobile columns hidden. |
| `/admin/usage` | 7 | 5 | Good ops density. Mobile routing table clips "Fallback", and the role pill "Fallback (3" is cut. |

---

## 3. Feature coverage vs DESIGN.md section 1

**Covered with credible UI:** landing and pricing; auth and six-step onboarding with consent; interview setup (type, role, level, duration, mode); device check; live room (pause, end, transcript, keyboard); the full report (dimension scores, per-question evidence, share); Resume Defense; resume analysis with ATS factors and suggestions; JD upload and skill match; gap-driven learning plan with tasks and reassessment entry; topic pages; question bank; code workspace; library; progress; bookmarks; notifications; profile, billing, privacy and recordings; admin overview, question review, rubrics, content with link checker, users, and usage/routing.

**No UI (spec'd or implied, not present):**
- **Reassessment flow.** The 8-minute, 3-question, no-credit check has no screen. The entry links drop into generic Setup, which charges a credit.
- **JD-targeted interview.** `?jd=` is never read. There is no "interviewing for: Razorpay SDE-1" state in Setup or the report.
- **Global search.** The button and `/` shortcut exist, but there is no handler or results UI.
- **Recording playback.** The report has no player or timestamps linked to the recording, though bookmarks cite "Q6 at 14:32".
- **Public sample report and Terms page.** "Read a sample report" only scrolls the landing page. Terms has no target.
- **Free-tier gated states.** There is no locked or basic report, no locked Resume Defense, no 20-minute cap UI, and no upgrade prompts at the point of need.
- **Help.** A `mailto:` only. There is no help or FAQ surface.

**Weak UI:**
- Live-room interviewer presence (no avatar or state, and "Listening" sits on a dashed line).
- Mobile tables across Jobs, Learn, Recordings, JD detail, Resume ATS, Pricing compare and Admin. These need card layouts, not clipped tables.
- Progress charts on mobile (unreadable axes, no summary text).
- Learning-task state is local to each page (`/app/learn` ticks do not reach `/app`).

---

## 4. Cross-page consistency problems

### 4.1 Session s-1107 (landing vs report vs rubric)
| Item | Landing (`data/marketing.ts`, `Landing.tsx`) | Report (`data/report.ts`) |
|---|---|---|
| Technical correctness | 68 | 58 |
| Concept / Conceptual understanding | 61 | 55 |
| Depth | 47 | 49 |
| Specificity | 52 | 57 |
| Clarity | 76 | 70 |
| Structure | 72 | 60 |
| Ownership | 66 | 68 |
| Dimensions assessed | "8 of 11" | all 11 |
| Label for 63 | "Readiness for SDE-1 backend" | Session score (Dashboard readiness is 61) |
| Q6 | "Two students tap Pay... 12:40 slot" at 18:40 | Samosa question at 16:50 |
| Start time | n/a | 19:42 IST (History says 20:15) |

- The admin rubric weights for Technical (25/15/15/10/10/10/5/5/5) applied to the report's scores give **60.9, not 63**. Ownership and Behavioural are marked unscored for Technical in the rubric, but the report scores them.
- The rubric's dimension names (Conceptual understanding, Logical reasoning, Depth of knowledge, Communication clarity, Answer structure) differ from the report's and landing's (Concept clarity, Reasoning, Depth, Clarity, Structure).
- The report's "Previous 58, +5" compares against s-1102, which is a Resume Defense session, not a Technical one.

### 4.2 Plan and entitlements (four sources disagree)
| Rule | Pricing (`data/marketing.ts`) | Billing (`data/account.ts`) | Actual Free user (`data/user.ts`, pages) |
|---|---|---|---|
| Pro interviews | 40 a month | 30 a month | Admin shows Pro at 17/30 |
| Packs | never expire | Valid 90 / 180 days | n/a |
| Free max length | 20 min | "longer than 30 min is Pro" | Setup locks only 45. History has 32-min Free sessions. |
| Resume Defense | Not in Free | Included in Free | Used (s-1102) |
| Dimension scores / full report | Not in Free | n/a | Full report shown |
| Learning plan | Not in Free | "limited" | Full plan |
| Video mode | Not in Free | Included | Selectable in Setup |
| JD | 1 JD match | JD matches 1 of 2 | Jobs says "Free keeps up to 5". Dashboard says "1 JD saved". 3 JDs listed. |
| Short-session rule | "under first two minutes doesn't count" | n/a | Setup: "before 5 minutes doesn't count" |

### 4.3 Recording and deletion policy
- Landing, onboarding and signup say recording is **off by default**. `DeviceCheck.tsx:29` defaults to `'full'`.
- There are four deletion promises: "immediate" (Device check), "within 24 hours" (Landing), "24h, backups 30 days" (Onboarding), "14 days to change your mind" (Privacy).

### 4.4 Session history vs everything else
- History header: 11 interviews, 386 min. The rows show 12 items ("Showing 12 of 12") summing to about 260 min. The dashboard says "All 11".
- Recordings lists an OS session on 19 Nov, CN TCP/IP on 12 Nov and Behavioural STAR on 9 Nov. None of these is in History.
- Progress activity has a session in the week of 12 Oct, before the first interview on 22 Oct. It also has 85 min on 9 Nov ("DSA round + full mock") and "Two DSA rounds, 9 Nov and 30 Nov", but History has one DSA, on 21 Nov.
- Progress says "No interview yet this week" while History has two on 7 Dec. It says "System Design first assessed 2 Nov", but there was a canteen design session on 30 Oct. It says "Backend reached benchmark 7 Dec", but s-1107 is 6 Dec.
- The readiness series starts the week of 12 Oct at 42, before any interview. The System Design competency history has 5 points; the others have 6.

### 4.5 Notifications vs source pages (`data/account.ts`)
- "5 of 5 tasks, 10-minute check with 4 questions". Learn says 3 tasks, 3 questions, 8 min. The topic page shows 3 of 4 tasks.
- "4 learning tasks due: B+ tree, covering indexes, process vs thread, LRU". The dashboard lists four different tasks.
- "3 of 7 claims demonstrated". Defense shows 2.
- "Week of 24 Nov: 3 interviews, 74 minutes". History has 2 sessions and 38 min.
- A 3 Dec notice mentions the fintech JD, which was added on 4 Dec.
- "Report ready Today 9:02" for a 6 Dec 20:15 session that "usually takes 2–3 min".

### 4.6 Resume Defense, resume, JD
- Defense (`data/defense.ts`): state machine Demonstrated, Redis cache and rate limit Not shown. Landing: state machine Not shown, cache Demonstrated, rate limit Partly.
- Resume suggestions quote originals ("Responsible for making the app faster") that are not in the v4 resume shown.
- The landing JD chips show Docker preferred as matched, but the resume has no Docker. They show Kafka required as missing; the real JD detail differs.
- Jobs list shows jd-2 at 84%. `/app/jobs/jd-2` shows 71% with jd-1's qualifications.

### 4.7 Learn, library, bookmarks
- Learn row scores 41/48 vs the topic page "49 on 6 Dec". Deadlock is High severity at 62, above the 60 bar.
- The topic page links "Reading EXPLAIN ANALYZE output", which is not in the library.
- Bookmarks: "Q6 at 14:32 composite index on (user_id, created_at)". The report's index question is Q4 at 10:05, on `canteen_id`. Bookmarked "How B+ trees make range queries cheap" and "Answering tell me about yourself" exist only in admin CMS data (`data/admin.ts`), not in the library or bank.
- Library has 15 notes. Admin content has 12 items.
- Privacy says "Job descriptions: 3 pasted, 1 uploaded" (4). Jobs has 3.

### 4.8 Admin numbers (`data/admin.ts`)
- Yearly Pro MRR: 18 x 2,999 / 12 = 4,498, shown as 4,487.
- "62% of net revenue" for ₹1,18,420, which is larger than the total net MRR of ₹64,100.
- The review-queue badge says 47. Five items are in review.
- The link checker says 6 broken of 40, and the table lists 5.

### 4.9 Links that show the wrong content
| Link | Source | Renders |
|---|---|---|
| `/app/interviews/s-1088/report`, `s-1102/report`, any id | `Dashboard.tsx:146`, `TopicDetail.tsx:55,183`, `ResumeDefense.tsx:67`, `settings/Privacy.tsx:170` | s-1107 "Backend SDE-1 · Technical" |
| `/app/learn/os-deadlock`, `dbms-transactions`, `api-idempotency`, `unit-testing`, `docker-basics` | Learn rows, `data/jobs.ts:113-116` | DBMS indexing |
| `/app/library/idempotency-keys` and any slug | Library, topic pages | Isolation levels |
| `/app/practice/code/idx-orders` (SQL) | `data/learn.ts:149` | LRU cache in Java |
| `/app/jobs/jd-2`, `jd-3` | Jobs list | jd-1 data under another title |
| `/app/interviews/new?mode=reassess&topic=...` | Dashboard, Learn | Generic 30-min Technical, consumes a credit |
| `/app/interviews/new?jd=...` | `JobList.tsx:72`, `JobDetail.tsx:45,186` | Generic setup, no JD |
| `#terms` | Signup consent, footer | Nothing |

---

## 5. Visual and UX defects

### 5.1 Accessibility: contrast (`src/index.css`)
| Token | Use | Ratio | Needs |
|---|---|---|---|
| `ink-3 #767A83` | Secondary text everywhere | 3.91 on paper, 3.64 on paper-2, 4.3 on white | 4.5. Use `#62666E` (5.24 / 4.88). |
| `ink-4 #A3A6AC` | Used as text (Live room: 20 uses; Onboarding: 7) | 2.22 | Use only for borders and disabled states, never for text. |
| `signal #D9501A` as text | Links, "Your gap" | 3.74 | Use `signal-2 #B8410F` for text (5.03). |
| White on `signal` button | Primary CTA | 4.11 | Use `#C2470F` (5.0) or `#B8410F` (5.52). |
| `warn #A86A12` | Amber text | 4.03 | Use `#8F5A0C` (5.25). |

### 5.2 Semantic colour misuse
- In the question bank, difficulty uses status colours: Easy green, Medium amber, Hard red. Difficulty is not a status. Use neutral ink-weight chips.
- Progress competency series use good/bad/info (green, red, blue) as categorical colours, so a red line reads as "bad".
- "In your gaps" and "Your gap" use signal, which DESIGN.md reserves for the single primary action.
- The onboarding Finish button is the only signal-filled primary button in the app. Elsewhere primary buttons are ink.
- Dashboard competency tone is absolute: Behavioural 69 is above the 65 benchmark but shows amber.

### 5.3 Mobile layout
- **Tables that clip critical columns:** Jobs (Status/Added/Actions), JD detail (Interview/Status), Learn gaps (Severity/Score/Status/Tasks), Recordings (Keep-for/Deleted-in/play/download/delete), Resume ATS bars, Question bank (Level/Status, and the expanded answer overflows "Type an answer"), Pricing compare (Pro/Pass), Landing coverage (Length/Levels), and Admin tables. None shows a horizontal-scroll cue.
- **Setup:** about 3000px of options with the Start CTA only at the bottom, and no sticky footer or summary.
- **Live room:** the fixed control bar sits over the middle of the transcript.
- **Landing Resume Defense:** the inline claim highlight spans become block elements, leaving "that" alone on a line.
- **Progress:** panel titles truncated ("Intervie... per ...", "Reassessm..."), and the axis labels are too small to read.
- **Notifications:** tab "Resume & plan 2" clips to read "Resume 8".
- **Bookmarks:** "Remove" wraps as an orphan.
- **Dashboard:** the "Review what you studied" ghost button is misaligned.
- **Device check:** the mobile copy tells the user to "pause with Space".

### 5.4 Desktop and interaction
- **Live room:** the left stage is a large empty area. The interviewer has no presence; "Listening" on a dashed line shows while the candidate is speaking. The demo-controls overlay covers the mic meter. The timer and typing continue behind the End dialog (09:20 then 09:21).
- **Global search** (`AppLayout.tsx:101-104`) is a `<button>` with no onClick. The `/` Kbd hint does nothing, and search is hidden on mobile.
- **Admin rubrics:** the weights table is clipped on desktop (HR/Behavioural columns cut).
- **Code workspace:** the example "ops" line overflows its panel. The page is 932px in a 900px viewport, so the editor scrolls the page.
- **Signup:** the right-panel background stops short of the footer.
- **Device check:** the disabled Start button is a flat grey with no reason shown.
- **Billing:** the checkout dialog label reads "Pro, yearly/year".

### 5.5 Verified working (keep)
Onboarding gating; setup, check and live navigation; Space pause overlay; End dialog; report Expand all and Share dialog; learn checkboxes; resume Accept with counters; privacy switches (`aria-checked` updates); type-to-confirm delete; billing checkout dialog; pricing Yearly toggle; admin approve with live counts; visible focus ring; mobile drawer. Primitives use correct roles (radiogroup, switch, tablist, dialog).

---

## 6. Prioritised fix list

### P0: blocks adoption (10)

1. **`src/pages/report/Report.tsx`.** `useParams().id` is read and ignored, so every report renders s-1107. **Fix:** key report data by session id (`reportsById` in `src/data/report.ts`), look up by `id`, and render a "Report not found / still processing" state for unknown ids. Add basic report data for s-1102, s-1094 and s-1088 at minimum.
2. **`src/pages/learn/TopicDetail.tsx`, `src/pages/library/Article.tsx`, `src/pages/practice/CodeWorkspace.tsx`, `src/pages/jobs/JobDetail.tsx`.** All four render a single hard-coded record (`topicDetail`, isolation-levels, `lruProblem`, jd-1) for any param. **Fix:** look up by `:topic` / `:slug` / `:id` from a map in the matching `src/data/*.ts`. Return a not-found state when there is no record. Do not fall back to a different record, because that shows the user wrong content. Support SQL exercises (`idx-orders`) in CodeWorkspace with a language switch.
3. **`src/pages/interview/InterviewSetup.tsx`.** There is no `useSearchParams` anywhere, so `?mode=reassess&topic=` and `?jd=` are dropped. The reassessment then says "Uses your last free interview", which contradicts the "doesn't use a credit, 8 min" promise on Dashboard and Learn. **Fix:** read the params. For `mode=reassess`, render a locked compact setup (topic, 3 questions, 8 min, "No credit used") that skips type and duration. For `jd`, prefill role and level and show a "Targeting: <JD title>" chip that carries through to Live and the report.
4. **Single entitlements source.** `src/data/marketing.ts`, `src/data/account.ts`, `src/data/user.ts`, `InterviewSetup.tsx` and `JobList.tsx` define plan limits independently and contradict each other (section 4.2). **Fix:** create `src/data/plans.ts` with one `entitlements` object per tier (interviews/mo, max minutes, modes, Resume Defense, report depth, learning plan, JD and resume limits, pack validity, short-session rule). Render Pricing, the Billing compare, Setup locks and the Jobs limit copy from it. Pick one value for each rule: Pro is 30 or 40, packs expire or do not, the short-session cut-off is 2 or 5 minutes.
5. **Free-tier gating in the product.** The Free user gets the full report, Resume Defense, video mode and lengths over 20 min, all of which Pricing says are paid. **Fix:** in `InterviewSetup.tsx`, lock every duration above `entitlements.Free.maxMinutes` (not only `m === 45`), lock Voice+video, and default to the longest allowed duration. In `Report.tsx`, render the basic report with a locked dimensions panel and one upgrade row. Gate `/app/defense` the same way. Alternatively, change Pricing to match what Free really gets. Either way, choose one.
6. **s-1107 has two truths.** `src/data/marketing.ts` and `src/pages/marketing/Landing.tsx` show different dimension scores, "8 of 11", a different Q6 and timestamps from `src/data/report.ts`. "63" is labelled readiness on landing, but readiness is 61 on Dashboard. **Fix:** have the landing excerpt import from `report.ts` (or a frozen `sampleReport` derived from it), and label 63 as "Session score". Align the start time (19:42 vs 20:15) with `data/interviews.ts`.
7. **Score does not match the rubric.** The Technical weights in the admin rubric give 60.9, not 63, and Ownership and Behavioural are scored though the rubric marks them unscored. Rubric dimension names also differ from the report's. **Fix:** compute `overall` in `src/data/report.ts` from the rubric weights in `src/data/admin.ts` (or show the weights on the report). Mark unscored dimensions "Not assessed in Technical". Use one dimension vocabulary across rubric, report and landing. "Previous 58" must compare against the last Technical session, not s-1102 (Resume Defense).
8. **`src/pages/interview/DeviceCheck.tsx:29`.** `useState<'full' | 'transcript'>('full')` preselects recording, against "off by default" on Landing, Onboarding and Signup. This is a trust and consent defect. **Fix:** default to `'transcript'` (or the user's onboarding choice from `user.ts`). Replace the four deletion promises (immediate / 24h / 24h+30-day backups / 14 days) with one policy string in `src/data/plans.ts` or a `policy.ts`, used on every page.
9. **Session history is not canonical.** The History header (11, 386 min) disagrees with its own 12 rows (about 260 min). Recordings, Progress, Learn activity and Notifications reference sessions that do not exist. **Fix:** make `src/data/interviews.ts` the only session list. Derive `user.stats`, Dashboard "All N", Progress activity and weekly totals, Recordings (filter `recorded: true`), and notification counts from it. Delete the hand-written activity in `src/data/learn.ts:187` and the readiness weeks before 22 Oct in `user.ts`.
10. **`src/index.css` contrast tokens.** ink-3 (3.91), signal as text (3.74), white on signal (4.11) and warn (4.03) fail AA, and ink-4 (2.22) is used for text. **Fix:** ink-3 to `#62666E`; signal text to `signal-2 #B8410F`; the signal button background to `#C2470F`; warn to `#8F5A0C`. Grep `text-ink-4` (LiveRoom has 20 uses, Onboarding 7) and move each to ink-3, keeping ink-4 for borders and disabled states.

### P1: fix before launch (18)

11. **Mobile tables become card lists.** Affects `src/pages/jobs/JobList.tsx`, `JobDetail.tsx` (skills), `src/pages/learn/LearningPlan.tsx` (gaps), `src/components/settings/Recordings.tsx`, `src/pages/resume/*` (ATS factors), `src/pages/practice/QuestionBank.tsx`. Key columns are clipped at 390px, and on Recordings the delete action is unreachable. **Fix:** below `md`, render each row as a stacked card (title, status pill, a meta line, and actions in a row). Add a shared `ResponsiveTable` primitive in `src/components/ui/` that takes a `mobileCard` renderer.
12. **Marketing compare tables on mobile.** `src/pages/marketing/Pricing.tsx` compare and the `Landing.tsx` coverage table clip their columns. **Fix:** on Pricing, use a tier switcher (Segmented: Free/Pro/Pass) showing one column. For coverage, use stacked rows. If horizontal scroll stays, add an edge fade and a "Scroll" hint.
13. **`src/layouts/AppLayout.tsx:101-104`.** Global search is a dead button and the `/` shortcut does nothing. **Fix:** open a command-palette `Dialog` that searches sessions, topics, library, questions and JDs from `src/data`, and bind `/` (ignored inside inputs). Show a search icon in the mobile top bar. If it will not ship, remove the button and the Kbd hint.
14. **`InterviewSetup.tsx` on mobile.** The Start CTA sits about 3000px down. **Fix:** add a sticky bottom bar with a summary ("Technical · SDE-1 · 20 min · Voice") and the Start button, and collapse the less-used sections (mode, focus areas) into disclosures.
15. **`src/pages/interview/LiveRoom.tsx` desktop stage.** A large empty area, no interviewer presence, and "Listening" shown while the candidate talks. **Fix:** give the stage an interviewer card (name, "Asking", "Listening" or "Thinking" state tied to the turn, the current question in large type). Reduce the stage height to its content. Move the demo controls off the mic meter.
16. **`LiveRoom.tsx` End dialog.** The timer and typing continue behind the dialog. **Fix:** opening End should pause the session clock and input, as Space-pause does, and resume on Cancel.
17. **`LiveRoom.tsx` mobile.** The fixed control bar covers the transcript. **Fix:** add bottom padding equal to the bar height plus the safe-area inset to the transcript scroller. Put the bar inside the layout flow (flex column) instead of `fixed` mid-page. Change "pause with Space" copy (here and in `DeviceCheck.tsx`) to the tap control on touch devices.
18. **`src/data/defense.ts` vs `src/data/marketing.ts`.** The evidence levels for state machine, cache and rate limit contradict each other. Notifications say 3 of 7 demonstrated while the page shows 2. **Fix:** make the landing excerpt and the notification text derive from `defense.ts`.
19. **`src/data/account.ts` notifications.** Every count disagrees with its source (section 4.5). **Fix:** build notification strings from `learn.ts`, `interviews.ts` and `defense.ts` with template functions, and fix the 3 Dec notice that references a JD added on 4 Dec. Set "report ready" a few minutes after the session ends.
20. **Bookmarks and library.** `src/pages/Bookmarks.tsx` data cites a Q6 at 14:32 that the report does not have, plus items found only in admin CMS. The library lacks "Reading EXPLAIN ANALYZE output", which the topic page links. **Fix:** store bookmarks as references (`{type, id, ts}`) resolved against `report.ts`, `library` and the bank. Add the missing note, or remove the link. Reconcile library notes (15) with CMS items (12).
21. **`src/pages/progress/Progress.tsx`.** It says "No interview yet this week" despite two on 7 Dec, and the System Design and Backend dates are wrong. **Fix:** derive this copy from `interviews.ts` (see P0 item 9). Give the series categorical ink-tint colours, not good/bad/info, with direct labels.
22. **`src/pages/app/Dashboard.tsx:166`.** "1 JD saved" while Jobs lists 3, and readiness 61 vs landing 63. **Fix:** count from `data/jobs.ts`. Set competency tone relative to each benchmark (at or above = good) rather than absolute thresholds.
23. **Learning-task state is per page.** Ticking in `/app/learn` does not update `/app` or the topic page (3 of 4 vs 3). **Fix:** move task completion into a small context or store (`src/state/learn.tsx`) used by Dashboard, LearningPlan and TopicDetail.
24. **Terms and sample report.** The `#terms` anchor is missing, so the signup consent link and the footer are dead. "Read a sample report" only scrolls. **Fix:** add `/terms` (and `/privacy` as a page, since the consent references it) and a public `/sample-report` that renders `Report.tsx` read-only with s-1107.
25. **Status colours used as categories.** In `src/pages/practice/QuestionBank.tsx`, difficulty is green/amber/red. "Your gap" labels use signal. **Fix:** use neutral chips for difficulty (dot count or ink weight). Keep good/warn/bad for states, and signal only for the single primary action. Make onboarding Finish an ink primary like the rest of the app.
26. **`src/pages/admin/Rubrics.tsx`.** The weights table clips the HR and Behavioural columns at 1440. **Fix:** wrap the table in `overflow-x-auto` with a sticky first column, or transpose it (dimensions as columns, interview types as rows). Rename the dimensions to the shared vocabulary from P0 item 7.
27. **`src/pages/marketing/Landing.tsx` Resume Defense on mobile.** The claim highlight spans break into block lines ("that" alone). **Fix:** keep the spans `inline` with `box-decoration-break: clone` and padding, and put any status label on a separate line below the bullet rather than inline.
28. **Recording playback.** There is no player on the report, though bookmarks and Recordings imply timestamps. **Fix:** add a compact audio player in the `Report.tsx` question rows (shown only when recorded), with "Jump to 10:05" links from each answer, and gate it on the recording setting.

### P2: polish (9)

29. **`src/data/admin.ts` and `src/pages/admin/Overview.tsx`.** Yearly MRR 4,487 should be 4,498. "62% of net revenue" is impossible. The review queue badge says 47 vs 5. The link checker says 6 but lists 5. **Fix:** compute the totals from rows, and show the share of gross collected for the cash figure.
30. **`src/pages/settings/Billing.tsx` checkout dialog.** The label reads "Pro, yearly/year". **Fix:** format as "Pro · ₹2,999 / year".
31. **`src/pages/Notifications.tsx` mobile tabs.** "Resume & plan 2" clips to read "Resume 8". **Fix:** let the Tabs scroll horizontally with a fade, or shorten to "Plan" with the count badge separated by spacing.
32. **`Progress.tsx` mobile.** Panel titles are truncated and axis labels are about 9px. **Fix:** let titles wrap to two lines. Use 12px tick labels, fewer ticks on mobile, and a one-line text summary above each chart.
33. **`src/pages/practice/CodeWorkspace.tsx`.** The example "ops" line overflows and the page is 932px in a 900px viewport. **Fix:** set `whitespace-pre-wrap break-words` on examples and size the workspace to `h-[calc(100dvh-header)]` with internal scroll.
34. **`src/pages/Bookmarks.tsx` mobile.** The "Remove" button wraps as an orphan. **Fix:** use an icon button with an `aria-label`, or a row-end overflow menu.
35. **`src/pages/auth/Signup.tsx`.** The right panel background ends before the footer. **Fix:** set `min-h-full` / `self-stretch` on the panel, or apply the background to the grid column.
36. **`src/pages/interview/DeviceCheck.tsx`.** Disabled Start is an unexplained grey. **Fix:** show the blocking reason next to it ("Allow microphone to continue") and use the standard disabled token.
37. **`src/data/learn.ts` severity and scores.** Deadlock is High at 62, above the 60 bar. Row scores 41/48 disagree with "49 on 6 Dec". **Fix:** derive severity from the score's distance below the benchmark, and take the latest score from the report data.

**Counts: P0 10, P1 18, P2 9 (37 items).**
