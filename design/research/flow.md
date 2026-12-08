# Mocklingo user-flow research

## Current flow
`/` -> `/signup` -> `/onboarding` (Profile, Resume, JD) -> `/app` or `/app/jobs/:id` -> `/app/interviews/new` -> `/app/interviews/check` -> `/app/interviews/live` -> report -> `/app/learn`.
Shell: Start-interview button + Home; Practise (Interviews, Resume Defense, Question bank); Prepare (Resume, JDs, Learning plan, Library); Track (Progress, Bookmarks); Settings.

## Friction (read: routes, onboarding, sidebar; other screens' internals are not checked)
- First interview: at least 8 screens (landing, signup, 3 onboarding steps, home, setup, device check) before the room; at least 7 clicks plus form typing. Any email verification adds more.
- Even skipping resume and JD takes 3 clicks through onboarding, then a separate "Start an interview".
- Onboarding never ends in an interview: it exits to Home, or "Save JD and see match" detours to the JD page.
- Profile comes first (4 fields), before the user has received any value.
- "Skip for now" drops all personalisation with no later prompt visible in onboarding.
- Sidebar has 9 destinations + Settings, mostly empty for a new user; the report -> gap -> learn -> reassess loop is not visible as a sequence.

## What others do
- Duolingo: lesson first, account asked afterwards to save progress ([breakdown](https://medium.com/product-breakdown/product-breakdown-3-learnings-from-the-duolingo-app-7cb4a2e15cb3); secondary source).
- Google Interview Warmup: pick a question set, answer, get transcript and insights; no grade, unlimited retries ([Google](https://blog.google/company-news/outreach-and-initiatives/grow-with-google/interview-warmup/)).
- Yoodli: role/JD in, tailored roleplay with follow-ups, feedback on content and delivery ([UW careers](https://careers.uw.edu/resources/medical-school-mock-interview-practice/), search summary).
- Khan Academy: short ungraded readiness check generates targeted practice; skills move through mastery levels ([help](https://support.khanacademy.org/hc/tr/articles/5548760867853)).

## Alternatives
### A. Interview first, sign up later
Landing "Try a 5-min interview" -> role chip (+ optional resume) -> mic check -> 3 questions -> partial report -> sign up to save and unlock gaps.
Nav: public `/try`; app shell unchanged after signup.
+ Fastest value (about 3 clicks). - Anonymous voice/AI cost and abuse; needs guest sessions, rate limits, consent before recording, claim-on-signup.

### B. Guided onboarding, ending in an interview
Signup -> one screen (role; resume and JD optional) -> mic check -> short first interview -> report -> 3 gaps -> learn -> reassess.
Nav: Home, Interview, Learn, Progress; resume/JD sit inside interview setup.
+ Keeps auth and cost control; personalised from session one. - Signup wall remains; resume parsing may delay the start (parse in background).

### C. Dashboard hub
Signup -> Home with a checklist (resume, JD, first interview) and one "next step" card.
Nav: Home, Practise, Prepare, Progress (sub-pages as tabs).
+ Smallest change; suits returning users and self-directed exploration. - New users still choose; slowest to first interview.

## Recommendation: B now, C's next-step card for returning users, A later
1. Merge onboarding to one screen; default the primary button to "Start 5-minute interview" with a prefilled setup. Do not detour to JD match.
2. Ask name, graduation year and experience later (keep only what question generation needs).
3. Report ends with one action: "Fix your top gap" -> topic -> "Reassess this gap" (the sidebar says reassessments are free; say so there).
4. Home shows one next step in the loop: interview -> report -> learn -> reassess.
5. Cut the sidebar to Home, Interviews, Learn, Progress, with Resume/JD grouped under "My profile"; Library, Question bank, Bookmarks under Learn.
Check before building: a short session under the 5-min rule does not count against quota (confirm it still yields a report).
Measure: signup -> first interview started, first report -> reassessment, day-7 return.
