/**
 * Resume Studio mock data. Version v4 is the active one and matches
 * `resume` in src/data/user.ts (ATS 78, Ananya_Kulkarni_Backend_v4.pdf).
 */

export interface ResumeVersion {
  id: string
  tag: string
  label: string
  fileName: string
  uploaded: string
  pages: number
  ats: number
  target: string
}

export const resumeVersions: ResumeVersion[] = [
  { id: 'v4', tag: 'v4', label: 'Backend, Dec', fileName: 'Ananya_Kulkarni_Backend_v4.pdf', uploaded: '3 Dec 2026', pages: 1, ats: 78, target: 'Backend SDE-1' },
  { id: 'v3', tag: 'v3', label: 'Backend, Nov', fileName: 'Ananya_Kulkarni_Backend_v3.pdf', uploaded: '12 Nov 2026', pages: 1, ats: 71, target: 'Backend SDE-1' },
  { id: 'v2', tag: 'v2', label: 'Service cos, Oct', fileName: 'Ananya_K_resume_GET.docx', uploaded: '6 Oct 2026', pages: 2, ats: 64, target: 'Graduate Engineer Trainee' },
  { id: 'v1', tag: 'v1', label: 'General, Sep', fileName: 'resume_final_FINAL.pdf', uploaded: '2 Sep 2026', pages: 2, ats: 52, target: 'Not set' },
]

export interface AtsFactor { key: string; label: string; score: number; weight: number; note: string }

export const atsBreakdown: AtsFactor[] = [
  { key: 'parse', label: 'Parsing & format', score: 92, weight: 20, note: 'Single column, selectable text, standard headings. One date range uses a different format.' },
  { key: 'sections', label: 'Section completeness', score: 88, weight: 15, note: 'Contact, education, skills, projects, internship present. No links section for GitHub repos.' },
  { key: 'keywords', label: 'Keyword coverage', score: 68, weight: 30, note: '17 of 25 keywords for Backend SDE-1 found. Missing ones are mostly tooling.' },
  { key: 'impact', label: 'Quantified impact', score: 71, weight: 25, note: '5 of 9 bullets have a number. The canteen app and PaperTrail bullets need more.' },
  { key: 'length', label: 'Length & density', score: 80, weight: 10, note: '1 page, 412 words. Skills line is long (22 items); trim what you cannot defend.' },
]

export const keywordsFound = [
  'Java', 'Spring Boot', 'REST APIs', 'Node.js', 'Express', 'PostgreSQL', 'SQL', 'Redis', 'Python',
  'FastAPI', 'Git', 'Linux', 'Data structures', 'OOP', 'Integration testing', 'Caching', 'Rate limiting',
]

export const keywordsMissing: { term: string; optional?: boolean; note: string }[] = [
  { term: 'Docker', note: 'Asked for in 8 of the last 10 Backend SDE-1 JDs we parsed.' },
  { term: 'CI/CD', note: 'Mention the pipeline you used in the internship, if you touched it.' },
  { term: 'JUnit / Mockito', note: 'You wrote integration tests; name the framework.' },
  { term: 'Unit testing', note: 'Only "integration test coverage" appears.' },
  { term: 'Microservices', note: 'KYC service was one of several; say so if true.' },
  { term: 'AWS / cloud', note: 'Any deployment target counts. QuickBite ran somewhere.' },
  { term: 'Kafka', optional: true, note: 'Optional. Listed as "nice to have" in 3 of 10 JDs.' },
  { term: 'System design', optional: true, note: 'Optional for SDE-1. Usually tested, rarely keyword-matched.' },
]

export const missingSkills: { skill: string; level: 'Required' | 'Common' | 'Nice to have'; how: string }[] = [
  { skill: 'Containerising a service (Docker)', level: 'Required', how: 'Write a Dockerfile for QuickBite and add it to the repo. About 2 hours.' },
  { skill: 'Unit tests with mocks', level: 'Required', how: 'Add JUnit 5 + Mockito tests to one Spring Boot service.' },
  { skill: 'CI pipeline', level: 'Common', how: 'GitHub Actions: build, test, lint on every push.' },
  { skill: 'Message queues', level: 'Nice to have', how: 'Read the library note on at-least-once delivery before claiming it.' },
]

export interface ParsedField { key: string; label: string; value: string; confidence: 'high' | 'low'; issue?: string }
export interface ParsedSection { id: string; title: string; fields: ParsedField[] }

export const parsedSections: ParsedSection[] = [
  {
    id: 'contact', title: 'Contact',
    fields: [
      { key: 'name', label: 'Name', value: 'Ananya Kulkarni', confidence: 'high' },
      { key: 'email', label: 'Email', value: 'ananya.k@student.example.in', confidence: 'high' },
      { key: 'phone', label: 'Phone', value: '+91 98xxx xx214', confidence: 'high' },
      { key: 'location', label: 'Location', value: 'Pune, Maharashtra', confidence: 'high' },
      { key: 'links', label: 'Links', value: 'github.com/ananyak · linkedin.com/in/ananya-k', confidence: 'low', issue: 'LinkedIn URL was split across two lines in the PDF and may be truncated.' },
    ],
  },
  {
    id: 'education', title: 'Education',
    fields: [
      { key: 'degree', label: 'Degree', value: 'B.Tech, Computer Science and Engineering', confidence: 'high' },
      { key: 'college', label: 'Institute', value: 'Pune Institute of Engineering (autonomous)', confidence: 'high' },
      { key: 'period', label: 'Period', value: 'Aug 2023 – Jun 2027', confidence: 'high' },
      { key: 'cgpa', label: 'CGPA', value: '8.4 / 10 (till sem 6)', confidence: 'high' },
      { key: 'class12', label: 'Class XII', value: '91.2%, CBSE, 2023', confidence: 'low', issue: 'Read as "912%". We assumed a missing decimal point.' },
    ],
  },
  {
    id: 'skills', title: 'Skills',
    fields: [
      { key: 'languages', label: 'Languages', value: 'Java, Python, JavaScript, C++, SQL', confidence: 'high' },
      { key: 'backend', label: 'Backend', value: 'Spring Boot, Node.js, Express, FastAPI', confidence: 'high' },
      { key: 'data', label: 'Data', value: 'PostgreSQL, Redis, SQLite', confidence: 'high' },
      { key: 'tools', label: 'Tools', value: 'Git, Linux, Postman, Tesseract', confidence: 'low', issue: '"Tesseract" was filed under tools; it is a library you used in PaperTrail.' },
    ],
  },
  {
    id: 'projects', title: 'Projects',
    fields: [
      { key: 'p1', label: 'QuickBite', value: 'Node.js, Express, PostgreSQL, Redis, React · 3 bullets', confidence: 'high' },
      { key: 'p2', label: 'PaperTrail', value: 'Python, FastAPI, Tesseract OCR, SQLite FTS5 · 2 bullets', confidence: 'high' },
    ],
  },
  {
    id: 'internship', title: 'Internship',
    fields: [
      { key: 'role', label: 'Role', value: 'Backend Intern', confidence: 'high' },
      { key: 'org', label: 'Organisation', value: 'Fintech startup, Bengaluru', confidence: 'high' },
      { key: 'period', label: 'Period', value: 'May 2026 – Jul 2026', confidence: 'low', issue: 'Written as "May–July \'26" here but "Aug 2023 – Jun 2027" in education. Parsers may read 26 as a day.' },
    ],
  },
]

export type CheckStatus = 'pass' | 'warn' | 'fail'
export const atsChecks: { group: string; items: { label: string; status: CheckStatus; detail: string }[] }[] = [
  {
    group: 'Layout',
    items: [
      { label: 'Single-column layout', status: 'pass', detail: 'Text reads top to bottom in the order a recruiter sees it.' },
      { label: 'No tables or text boxes', status: 'pass', detail: 'Skills are a plain list, not a table.' },
      { label: 'No header/footer text', status: 'pass', detail: 'Contact details sit in the body, where most parsers look.' },
      { label: 'No images or icons', status: 'pass', detail: 'Phone and email icons were removed in v3.' },
    ],
  },
  {
    group: 'Content',
    items: [
      { label: 'Contact details at the top', status: 'pass', detail: 'Name, email, phone and city in the first 3 lines.' },
      { label: 'Standard section headings', status: 'pass', detail: '"Education", "Skills", "Projects", "Experience".' },
      { label: 'Consistent date format', status: 'warn', detail: 'Two styles: "Aug 2023 – Jun 2027" and "May–July \'26". Use "Mon YYYY" everywhere.' },
      { label: 'Bullets start with a verb', status: 'warn', detail: '2 bullets start with "Worked on" or "Responsible for".' },
      { label: 'Skills listed are used in a bullet', status: 'fail', detail: 'C++ and Postman appear only in the skills line. Interviewers will ask; remove or add evidence.' },
    ],
  },
  {
    group: 'File',
    items: [
      { label: 'File name', status: 'pass', detail: 'Ananya_Kulkarni_Backend_v4.pdf has your name and no "final_FINAL".' },
      { label: 'Fonts embedded and standard', status: 'pass', detail: 'Calibri 10.5pt body, 13pt headings. All glyphs extract cleanly.' },
      { label: 'Text is selectable (not scanned)', status: 'pass', detail: '412 words extracted.' },
      { label: 'File size', status: 'pass', detail: '96 KB. Most portals cap uploads at 2 MB.' },
    ],
  },
]

export interface Suggestion {
  id: string
  section: string
  original: string
  suggested: string
  reason: string
  /** placeholders the candidate must fill with their own real numbers */
  needsNumber?: boolean
}

export const suggestions: Suggestion[] = [
  {
    id: 'sg-1', section: 'Projects · QuickBite',
    original: 'Worked on backend of canteen app using Node and Redis',
    suggested: 'Built the order API for QuickBite (Node.js, Express, PostgreSQL); cached the menu in Redis and rate-limited order creation to [N] requests/min per student during fest week',
    reason: '"Worked on" hides what you owned. Name the component, the stack, and the one decision an interviewer will ask about (why Redis).',
    needsNumber: true,
  },
  {
    id: 'sg-2', section: 'Projects · QuickBite',
    original: 'Responsible for making the app faster',
    suggested: 'Cut average pickup wait from ~18 to ~7 minutes by moving to 10-minute pickup slots with an order state machine (placed → preparing → ready → collected)',
    reason: 'You already have this number in v3. Put the mechanism next to the result so the claim is defensible.',
  },
  {
    id: 'sg-3', section: 'Projects · PaperTrail',
    original: 'Made a search engine for notes using OCR',
    suggested: 'OCR pipeline (Tesseract) over 2,300 pages of scanned lecture notes; BM25-ranked full-text search with SQLite FTS5, p95 query time [X] ms',
    reason: 'Specific scale and ranking method. Add query latency only if you measured it.',
    needsNumber: true,
  },
  {
    id: 'sg-4', section: 'Internship',
    original: 'Wrote test cases and improved coverage',
    suggested: 'Raised integration test coverage of the KYC status service from 52% to 78% (JUnit 5, Testcontainers for PostgreSQL)',
    reason: 'Adds the framework names recruiters search for. Check that Testcontainers is accurate before accepting.',
  },
  {
    id: 'sg-5', section: 'Skills',
    original: 'Java, Python, JavaScript, C++, SQL, Spring Boot, Node.js, Express, FastAPI, PostgreSQL, Redis, SQLite, Git, Linux, Postman, Tesseract, HTML, CSS, React, MongoDB, Firebase, Figma',
    suggested: 'Languages: Java, Python, JavaScript, SQL · Backend: Spring Boot, Node.js, Express, FastAPI · Data: PostgreSQL, Redis · Tools: Git, Linux, Docker (once added)',
    reason: '22 items reads as a list of tutorials. Keep what at least one bullet backs up. MongoDB, Firebase and Figma have no evidence on the page.',
  },
]
