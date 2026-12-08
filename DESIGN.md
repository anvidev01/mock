# Mocklingo front end: brief for everyone building or reviewing it

Mocklingo is an interview-preparation product for Indian engineering students and freshers (campus and off-campus placements, SDE-1 / backend / full-stack roles). This repo is the **front end only**: React 18 + TypeScript + Vite + Tailwind v4 + react-router 6. Every screen uses mock data. The back end comes later, so components should take data as props or read from `src/data/*`. Don't hard-code data inside JSX, so it can be swapped for API calls.

## 1. What competitors do, and what we take from them

| Product | What's worth taking | What we do differently |
|---|---|---|
| Google Interview Warmup | Spoken answers, transcript, highlighting job-related terms | Follow-up questions, scoring, and a plan for what to do next |
| Final Round AI, Huru, Yoodli | Live voice interviews, filler-word and pace stats, instant feedback | Feedback quotes what you actually said; less "AI magic" |
| interviewing.io, Pramp/Exponent | Realistic structure, rubric feedback, role-specific tracks | Available any time, built from *your* resume |
| Big Interview, InterviewBuddy | Curriculum + practice, HR/behavioural libraries | Curriculum is generated from measured gaps |
| Jobscan, Teal, Rezi, Enhancv | ATS score, keyword match against a JD, bullet rewrites, resume versions | JD match feeds straight into interview questions |
| LeetCode, GFG, InterviewBit, PrepInsta | Question bank with tags/difficulty/company, coding editor, topic-wise practice | Practice is ordered by your weak areas; reassessment shows if you actually improved |

**Features every screen set must cover** (from the product spec): registration and onboarding · resume upload (PDF/DOCX), parsing, ATS score, keywords, missing skills, suggestions, versions · JD upload/paste, required vs preferred, match and gap · adaptive voice-first interviews (technical, DSA, OOP, DBMS, OS, CN, backend/APIs, fresher system design, project, HR, behavioural; difficulty, duration, type) · STT/TTS, live transcript, pause/resume, optional video with camera/mic check and explicit recording consent · **Resume Defense** with evidence levels (demonstrated / partly shown / not shown / not yet asked) · evidence-based reports (technical correctness, concepts, problem solving, reasoning, depth, relevance, specificity, clarity, structure, ownership, behavioural) with answer-level feedback quoting the transcript · Knowledge Gap Engine (subject → competency → subtopic, roadmap, resources, tasks, reassessment) · progress dashboards, history, competency trends · knowledge base, question bank, coding practice, bookmarks, notifications, settings, feedback · privacy, consent, data deletion, recordings · freemium + Pro + interview packs, usage limits, billing history · admin CMS (questions, rubrics, learning content) and internal analytics (AI usage, infra cost, business).

## 2. Things that make a site look AI-generated. None of these are allowed.

Visual:
- Purple/indigo/violet/blue gradients, gradient text, glowing blobs, aurora or mesh backgrounds, glassmorphism, neon on dark.
- Tailwind defaults showing through: `slate-*`, `gray-*`, `indigo-*`, `violet-*`, `blue-500`, `rounded-2xl`/`rounded-3xl` everywhere, `shadow-lg`/`shadow-xl` on every card. **Use only the tokens in `src/index.css`** (`paper`, `surface`, `line`, `ink`, `ink-2..4`, `signal`, `good`, `warn`, `bad`, `info`, `room`), radii `rounded-xs/sm/md/lg`, and hairline borders instead of shadows.
- An icon in a coloured rounded square at the top of every card. Three or six identical feature cards in a grid. Bento grids. "Step 1 / 2 / 3" circles joined by a line.
- Circular progress rings for every number. We show numbers in mono with bars or plain text.
- Fade-up-on-scroll for everything, hover-lift on cards, bouncing or pulsing decoration. Motion only where it means something (a live recording dot, a transcript arriving).
- Stock photos, 3D blobs, illustrated people, emoji used as icons (✨🚀🎯💡), sparkle icons next to "AI".
- A centred hero with a pill badge ("✨ New: AI-powered…"), a giant gradient headline, two buttons and a floating dashboard screenshot.
- Every section the same height with the same centred layout and spacing.

Copy:
- Banned words and phrases: unlock, unleash, elevate, supercharge, empower, revolutionise, seamless(ly), effortless(ly), cutting-edge, state-of-the-art, game-changer, harness, leverage, delve, journey, "take your X to the next level", "in today's competitive landscape", "AI-powered" as a label, "dream job", "ace your interview", "land your dream job", "say goodbye to", "look no further", "whether you're X or Y".
- No made-up social proof: no testimonials with names and stock avatars, no "Trusted by 10,000+ students", no fake company logo strip, no star ratings. We are a new product, so be honest: a sample report, real example questions and real numbers from the demo user say more.
- No em-dash chains or triads ("fast, smart, and reliable"). Don't open with a rhetorical question. Write like a careful senior engineer explaining the product to a junior: concrete, specific, occasionally dry.
- Use specific numbers and examples ("Why did you pick Redis over an in-process LRU for the menu cache?"), never "Lorem ipsum" or "Feature one". Round numbers like 10,000 / 99% / 5x look invented, so prefer believable ones (2,300 pages, 78%, 7 minutes).
- Indian context where natural: INR with GST, campus drives, TPO, CGPA, off-campus, notice period, service vs product companies. British/Indian spelling ("practise" as a verb, "programme" is fine but not required; keep "analyze" vs "analyse" consistent: **use "analyse"**).
- No exclamation marks in UI copy. Empty states and errors say what happened and what to do.

Structure:
- Real products are uneven. Vary density: some sections are dense tables, some are a single sentence. Use asymmetric grids (`grid-cols-[1.6fr_1fr]`) more than equal thirds.
- Show the product itself (rendered with real components and mock data) instead of describing it.

## 3a. Direction v2 (current; overrides section 3 where they differ)
- Green-black ink on warm white. `pine` for large brand surfaces, `mark` (lime highlighter, `.mark`) for the resume claim or phrase under question, `signal` vermilion only for live/recording and errors of urgency. Primary buttons are ink.
- Fonts: Schibsted Grotesk (display, `font-display`, h1/h2), Instrument Sans (UI), Newsreader italic (what the candidate said), IBM Plex Mono (scores, timestamps).
- Radii 8/12/18. Hairline borders, one soft shadow only on the floating product surface of a hero.
- Principles: show the product working; one focal point per screen; switchable views over stacked static blocks; feedback as numbers tied to quotes; start from a pick, not a form.
- Never claim features that don't exist: payments, video/recording storage, Android app, partners, user counts.

## 3. Design system (read `src/index.css`, `src/components/ui/*`, `src/layouts/*`)

- Fonts: IBM Plex Sans (UI), IBM Plex Mono (numbers, scores, timestamps, small labels via `.eyebrow`), Newsreader serif (**marketing headlines and the report's summary paragraph only**).
- Colour: warm paper background, white `surface` panels with `border-line`, ink text. `signal` (vermilion) is the only accent. Use it for the recording/live indicator, the main marketing CTA, and a rare highlight. Status colours (`good/warn/bad`) only for status.
- Components (import from `@/components/ui/primitives` and `@/components/ui/charts`): `Button`, `ButtonLink`, `buttonClass`, `Panel`, `PanelHeader`, `PageHeader`, `Badge`, `EvidenceTag` (+ `Evidence` type), `Input`, `Textarea`, `Select`, `Checkbox`, `Toggle`, `Segmented`, `Tabs`, `Kbd`, `Avatar`, `EmptyState`, `Callout`, `Stat`, `Divider`, `Dialog`; `Score`, `Meter`, `Sparkline`, `LineChart`, `Legend`, `BarChart`, `scoreTone`. Icons: `lucide-react`, size 14–18, `strokeWidth={1.75}`, used inline next to text, never in a coloured tile.
- Text sizes: page title 22px semibold; panel title 14px semibold; body 14–15px; secondary 13px `text-ink-3`. Tables: 13.5px, header row `bg-paper-2 text-ink-3 text-[12px]`.
- Layout: the candidate app content area is max ~1240px inside `AppLayout`. Every page must work at 390px wide (stack columns, scroll tables horizontally with `overflow-x-auto`).
- Accessibility: real `<button>`/`<a>`, labels on inputs, `aria-*` on custom controls, visible focus (global), contrast at least AA, don't rely on colour alone (the evidence tags have text).
- Interactions should work with local state: tabs switch, filters filter, toggles toggle, dialogs open, multi-step flows advance, the live interview room runs a scripted demo with a timer. No dead buttons where it's cheap to make them do something.

## 4. Canonical data

`src/data/user.ts` is the single source for the signed-in candidate (Ananya Kulkarni, final-year B.Tech CSE, Pune, targeting Backend SDE-1), competency scores, readiness trend, resume projects (QuickBite, PaperTrail, fintech internship), plan/usage (Free, 2 of 3 interviews used, resets 1 Jan 2027), stats and recent sessions. **Use these values; don't contradict them.** Session `s-1107` is the latest technical interview (score 63) and is the one the report page shows. Put area-specific mock data in `src/data/<area>.ts`.

## 5. Working rules for builder agents

- Only create or edit files in the areas assigned to you (pages + your own `src/data/<area>.ts` + optional `src/components/<area>/*`). Do not edit `src/components/ui/*`, `src/layouts/*`, `src/index.css`, `src/App.tsx`, or `src/data/user.ts`. If you need a primitive that isn't there, build it locally in your area folder.
- The route table is in `src/App.tsx`. Link between pages with these routes.
- Before finishing: `npm run typecheck` must pass, and you must look at your pages. The dev server runs on http://localhost:5173 (start it with `npx vite --port 5173` in the background if it's not running). Take screenshots with `node scripts/shoot.mjs --out review/screens/<area> /route ...` (add `--mobile` for 390px), open the PNGs, and fix what looks wrong.
