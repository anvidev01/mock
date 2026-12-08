/** Saved job descriptions and the JD-vs-resume analysis for jd-1. Company names are generic on purpose. */

export type JobStatus = 'Preparing' | 'Applied' | 'Interview scheduled' | 'Not applying'

export interface SavedJob {
  id: string
  title: string
  company: string
  sector: string
  location: string
  ctc: string
  match: number
  added: string
  status: JobStatus
  source: 'Pasted text' | 'PDF' | 'Link'
  resumeVersion: string
  gaps: string[]
  practised: number
}

export const savedJobs: SavedJob[] = [
  {
    id: 'jd-1', title: 'SDE-1, Backend', company: 'Series B payments company', sector: 'Fintech', location: 'Bengaluru · hybrid',
    ctc: '₹14–18 LPA', match: 71, added: '4 Dec 2026', status: 'Preparing', source: 'Pasted text', resumeVersion: 'v4',
    gaps: ['Docker', 'Unit testing', 'Kafka'], practised: 1,
  },
  {
    id: 'jd-2', title: 'Graduate Engineer Trainee', company: 'Large IT services firm', sector: 'IT services', location: 'Pune / Hyderabad',
    ctc: '₹4.5 LPA + ₹1.5 L joining', match: 84, added: '21 Nov 2026', status: 'Interview scheduled', source: 'PDF', resumeVersion: 'v2',
    gaps: ['Aptitude round', 'SQL joins'], practised: 2,
  },
  {
    id: 'jd-3', title: 'Associate Software Engineer', company: 'B2B SaaS, HR tech', sector: 'SaaS', location: 'Remote (India)',
    ctc: '₹9–11 LPA', match: 66, added: '17 Nov 2026', status: 'Applied', source: 'Link', resumeVersion: 'v3',
    gaps: ['TypeScript', 'AWS', 'GraphQL'], practised: 0,
  },
]

export const sampleJd = `SDE-1, Backend (Payments Platform)
Bengaluru · Hybrid (3 days in office) · 0–2 years

About the team
We run the ledger and payouts services that move money for ~40,000 merchants. You will join a team of 7 engineers working on the payouts API and its reconciliation jobs.

What you will do
- Build and maintain REST APIs in Java (Spring Boot) for payout creation and status
- Write unit and integration tests; keep coverage above 75% on the services you own
- Design PostgreSQL schemas and write queries that hold up at ~1,200 writes/sec at peak
- Debug production issues with logs and metrics; take part in an on-call rotation after 3 months
- Package services with Docker and ship through our CI/CD pipeline

Must have
- B.E./B.Tech in CS or related field (2026 or 2027 batch)
- Strong fundamentals in data structures, algorithms and OOP
- Working knowledge of Java or another JVM language
- SQL and relational database design, including indexes and transactions
- Experience building at least one REST API end to end
- Unit testing (JUnit or similar)

Good to have
- Docker and a CI/CD tool (GitHub Actions, Jenkins)
- Exposure to Kafka or another message queue
- Caching with Redis
- Basic understanding of idempotency in payment APIs

Selection process: online assessment (2 DSA problems, 75 min) → 2 technical interviews → hiring manager → HR.`

export type MatchLevel = 'matched' | 'partial' | 'missing'

export interface Requirement {
  text: string
  kind: 'required' | 'preferred'
  level: MatchLevel
  evidence?: string
  source?: string
  note?: string
}

export const jdAnalysis = {
  id: 'jd-1',
  summary: 'Backend SDE-1 on a payouts API team. Java/Spring Boot services over PostgreSQL, tested and shipped through Docker and CI/CD. On-call after 3 months. Interview loop leans on DSA, SQL/transactions and API design.',
  facts: [
    { k: 'Level', v: 'SDE-1, 0–2 yrs' },
    { k: 'Batch', v: '2026 / 2027' },
    { k: 'Stack', v: 'Java, Spring Boot, PostgreSQL, Docker' },
    { k: 'Location', v: 'Bengaluru, hybrid 3 days' },
    { k: 'Rounds', v: 'OA (2 DSA, 75 min) → 2 tech → HM → HR' },
  ],
  requirements: [
    { text: 'B.E./B.Tech in CS, 2026 or 2027 batch', kind: 'required', level: 'matched', evidence: 'B.Tech, Computer Science and Engineering · Aug 2023 – Jun 2027', source: 'Education' },
    { text: 'Data structures, algorithms and OOP', kind: 'required', level: 'partial', evidence: 'Skills line only. No competitive programming profile or DSA evidence on the page.', source: 'Skills', note: 'Your DSA score is 58 against a 70 benchmark. Expect this in the OA.' },
    { text: 'Java or another JVM language', kind: 'required', level: 'matched', evidence: '"Built 6 REST endpoints for the KYC status service (Spring Boot)"', source: 'Internship' },
    { text: 'SQL and relational design, incl. indexes and transactions', kind: 'required', level: 'partial', evidence: '"Designed the order state machine…" (PostgreSQL in stack)', source: 'QuickBite', note: 'Nothing mentions indexes or transactions. DBMS score 49.' },
    { text: 'At least one REST API built end to end', kind: 'required', level: 'matched', evidence: '"Built 6 REST endpoints for the KYC status service (Spring Boot)"', source: 'Internship' },
    { text: 'Unit testing (JUnit or similar)', kind: 'required', level: 'partial', evidence: '"Raised integration test coverage of the service from 52% to 78%"', source: 'Internship', note: 'Integration, not unit. Name JUnit if you used it.' },
    { text: 'Docker and a CI/CD tool', kind: 'preferred', level: 'missing', note: 'Not on the resume.' },
    { text: 'Kafka or another message queue', kind: 'preferred', level: 'missing', note: 'Not on the resume. Fine to skip for SDE-1; do not claim it.' },
    { text: 'Caching with Redis', kind: 'preferred', level: 'matched', evidence: '"Used Redis to cache the menu and rate-limit order creation"', source: 'QuickBite' },
    { text: 'Idempotency in payment APIs', kind: 'preferred', level: 'missing', note: 'Likely to come up anyway on a payouts team.' },
  ] as Requirement[],
  skills: [
    { skill: 'Java / Spring Boot', jd: 'Required', resume: 'Internship, 10 weeks', interview: 70, level: 'matched' as MatchLevel },
    { skill: 'Data structures & algorithms', jd: 'Required', resume: 'Skills line only', interview: 58, level: 'partial' as MatchLevel },
    { skill: 'SQL, indexes, transactions', jd: 'Required', resume: 'PostgreSQL in 1 project', interview: 49, level: 'partial' as MatchLevel },
    { skill: 'REST API design', jd: 'Required', resume: '2 projects + internship', interview: 70, level: 'matched' as MatchLevel },
    { skill: 'Unit testing', jd: 'Required', resume: 'Integration tests only', interview: null, level: 'partial' as MatchLevel },
    { skill: 'Docker', jd: 'Preferred', resume: 'Not mentioned', interview: null, level: 'missing' as MatchLevel },
    { skill: 'CI/CD', jd: 'Preferred', resume: 'Not mentioned', interview: null, level: 'missing' as MatchLevel },
    { skill: 'Redis', jd: 'Preferred', resume: 'QuickBite', interview: 64, level: 'matched' as MatchLevel },
    { skill: 'Kafka / queues', jd: 'Preferred', resume: 'Not mentioned', interview: null, level: 'missing' as MatchLevel },
  ],
  gaps: [
    { title: 'Transactions and isolation levels', why: 'Payouts means money moving between rows. Expect "what happens if two payouts debit the same balance at once?"', effort: '3 h', learn: '/app/learn/dbms-transactions', read: '/app/library/isolation-levels' },
    { title: 'Idempotency keys for POST /payouts', why: 'Not in the JD body text, but every payments interviewer asks how a retry avoids paying twice.', effort: '1.5 h', learn: '/app/learn/api-idempotency', read: '/app/library/idempotency-keys' },
    { title: 'Unit tests with JUnit 5 and Mockito', why: 'Required. Your resume only shows integration tests.', effort: '4 h', learn: '/app/learn/unit-testing', read: '/app/library/junit-mockito-basics' },
    { title: 'Docker for one of your projects', why: 'Preferred, and cheap to fix: a Dockerfile for QuickBite lets you add it honestly.', effort: '2 h', learn: '/app/learn/docker-basics', read: '/app/library/dockerfile-for-node' },
  ],
  topics: [
    { topic: 'DSA: arrays, hashing, two pointers', share: 30, sample: 'Given payout amounts and a target, find two that reconcile to it.' },
    { topic: 'SQL and transactions', share: 22, sample: 'Write a query for merchants with failed payouts in the last 24h. Which index helps?' },
    { topic: 'API design & idempotency', share: 18, sample: 'Design POST /payouts so a client retry never creates two payouts.' },
    { topic: 'Your internship (KYC service)', share: 15, sample: 'Walk me through one endpoint you built. What happened when the upstream KYC provider timed out?' },
    { topic: 'OOP & Java', share: 10, sample: 'equals() and hashCode() contract. What breaks in a HashMap if you override only one?' },
    { topic: 'Behavioural', share: 5, sample: 'Tell me about a bug you shipped and how you found it.' },
  ],
}
