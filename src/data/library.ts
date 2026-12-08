/** Knowledge base: in-house notes and external references. */

export type LibSubject = 'DBMS' | 'OS' | 'CN' | 'DSA' | 'OOP' | 'Backend' | 'System design' | 'Interviews'

export interface Note {
  slug: string
  title: string
  subject: LibSubject
  summary: string
  minutes: number
  reviewed: string
  reviewer: string
  gap?: boolean
}

export interface ExternalRef {
  title: string
  subject: LibSubject
  kind: 'Official docs' | 'Book' | 'Lecture series' | 'Paper'
  source: string
  url: string
  note: string
  free: boolean
}

export const libSubjects: LibSubject[] = ['DBMS', 'OS', 'CN', 'DSA', 'OOP', 'Backend', 'System design', 'Interviews']

export const notes: Note[] = [
  { slug: 'isolation-levels', title: 'Transaction isolation levels in PostgreSQL and MySQL', subject: 'DBMS', summary: 'The four SQL-standard levels, which anomaly each one allows, and where the two databases differ from the standard.', minutes: 14, reviewed: '18 Nov 2026', reviewer: 'R. Iyer', gap: true },
  { slug: 'btree-indexes', title: 'How a B-tree index is used (and when the planner ignores it)', subject: 'DBMS', summary: 'Selectivity, composite index column order, index-only scans and why LIKE \'%foo\' cannot use the index.', minutes: 11, reviewed: '2 Nov 2026', reviewer: 'R. Iyer', gap: true },
  { slug: 'normalisation-3nf', title: 'Normalisation up to BCNF with one worked table', subject: 'DBMS', summary: 'A canteen orders table taken from 1NF to BCNF, with the functional dependencies written out.', minutes: 9, reviewed: '27 Oct 2026', reviewer: 'S. Menon' },
  { slug: 'deadlocks', title: 'Deadlocks: the four Coffman conditions in practice', subject: 'OS', summary: 'Lock ordering, timeouts and detection, with an example of two DB transactions deadlocking.', minutes: 8, reviewed: '9 Nov 2026', reviewer: 'A. Deshpande', gap: true },
  { slug: 'page-faults', title: 'Virtual memory and what happens on a page fault', subject: 'OS', summary: 'Page tables, the TLB, minor vs major faults, and the questions interviewers chain after this one.', minutes: 12, reviewed: '9 Nov 2026', reviewer: 'A. Deshpande', gap: true },
  { slug: 'process-vs-thread', title: 'Processes, threads and what they share', subject: 'OS', summary: 'Address space, stacks, file descriptors; why a thread crash can take down the process.', minutes: 6, reviewed: '14 Oct 2026', reviewer: 'A. Deshpande' },
  { slug: 'tcp-handshake', title: 'TCP connection setup and teardown', subject: 'CN', summary: 'Three-way handshake, TIME_WAIT, and what a SYN flood exploits.', minutes: 7, reviewed: '21 Oct 2026', reviewer: 'S. Menon' },
  { slug: 'https-request', title: 'One HTTPS request, end to end', subject: 'CN', summary: 'DNS, TCP, TLS 1.3, HTTP/2, and which parts a backend engineer is expected to explain in detail.', minutes: 13, reviewed: '30 Oct 2026', reviewer: 'S. Menon' },
  { slug: 'lru-cache', title: 'LRU cache: hash map plus doubly linked list', subject: 'DSA', summary: 'Why both structures are needed, sentinel nodes, and the follow-up about thread safety.', minutes: 8, reviewed: '25 Nov 2026', reviewer: 'K. Bhat' },
  { slug: 'bfs-grids', title: 'Multi-source BFS on grids', subject: 'DSA', summary: 'Rotting oranges, walls and gates, and how to spot that a problem wants BFS levels.', minutes: 7, reviewed: '12 Nov 2026', reviewer: 'K. Bhat' },
  { slug: 'solid-with-examples', title: 'SOLID, with examples small enough to say out loud', subject: 'OOP', summary: 'Each principle in one paragraph and one 10-line Java example. Skips the parts interviewers rarely ask.', minutes: 10, reviewed: '5 Oct 2026', reviewer: 'K. Bhat' },
  { slug: 'idempotency-keys', title: 'Idempotency keys for payment APIs', subject: 'Backend', summary: 'Storing the key and response, handling concurrent retries, and when to return 409.', minutes: 9, reviewed: '28 Nov 2026', reviewer: 'R. Iyer', gap: true },
  { slug: 'redis-rate-limiting', title: 'Rate limiting with Redis: fixed and sliding windows', subject: 'Backend', summary: 'INCR + EXPIRE, sorted-set sliding window, and why the check and increment must be atomic.', minutes: 10, reviewed: '16 Nov 2026', reviewer: 'R. Iyer' },
  { slug: 'fresher-system-design', title: 'System design for freshers: what is actually expected', subject: 'System design', summary: 'Requirements, a rough estimate, one diagram, one deep dive. Where SDE-1 candidates lose marks.', minutes: 15, reviewed: '1 Dec 2026', reviewer: 'K. Bhat', gap: true },
  { slug: 'star-for-freshers', title: 'STAR answers when your only experience is college projects', subject: 'Interviews', summary: 'How to pick stories from projects, fests and the internship without overclaiming.', minutes: 6, reviewed: '19 Nov 2026', reviewer: 'S. Menon' },
]

export const externalRefs: ExternalRef[] = [
  { title: 'PostgreSQL documentation, ch. 13: Concurrency Control', subject: 'DBMS', kind: 'Official docs', source: 'postgresql.org', url: 'https://www.postgresql.org/docs/current/mvcc.html', note: 'The source for how PostgreSQL implements each isolation level. Read 13.2.', free: true },
  { title: 'MySQL 8.0 Reference: InnoDB Transaction Isolation Levels', subject: 'DBMS', kind: 'Official docs', source: 'dev.mysql.com', url: 'https://dev.mysql.com/doc/refman/8.0/en/innodb-transaction-isolation-levels.html', note: 'Explains gap locks and consistent reads in REPEATABLE READ.', free: true },
  { title: 'Database System Concepts (Silberschatz, Korth, Sudarshan)', subject: 'DBMS', kind: 'Book', source: 'McGraw Hill, 7th ed.', url: 'https://db-book.com/', note: 'The usual university text. Chapters 17–18 for transactions.', free: false },
  { title: 'Operating Systems: Three Easy Pieces', subject: 'OS', kind: 'Book', source: 'Arpaci-Dusseau', url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/', note: 'Free online. The virtualisation and concurrency parts cover most interview OS questions.', free: true },
  { title: 'NPTEL: Operating Systems', subject: 'OS', kind: 'Lecture series', source: 'nptel.ac.in', url: 'https://nptel.ac.in/', note: 'Useful if you prefer lectures. Watch at 1.5x and take notes.', free: true },
  { title: 'Computer Networking: A Top-Down Approach', subject: 'CN', kind: 'Book', source: 'Kurose & Ross', url: 'https://gaia.cs.umass.edu/kurose_ross/', note: 'Chapters 2–3 are enough for most SDE-1 rounds.', free: false },
  { title: 'MDN: An overview of HTTP', subject: 'CN', kind: 'Official docs', source: 'developer.mozilla.org', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', note: 'Short and accurate. Status codes reference is also here.', free: true },
  { title: 'Redis docs: INCR pattern for rate limiting', subject: 'Backend', kind: 'Official docs', source: 'redis.io', url: 'https://redis.io/docs/latest/commands/incr/', note: 'Read the "Pattern: Rate limiter" section.', free: true },
  { title: 'Designing Data-Intensive Applications', subject: 'System design', kind: 'Book', source: 'Kleppmann, O\'Reilly', url: 'https://dataintensive.net/', note: 'More than you need for SDE-1. Chapter 7 (Transactions) is worth it now.', free: false },
  { title: 'A Critique of ANSI SQL Isolation Levels', subject: 'DBMS', kind: 'Paper', source: 'Berenson et al., 1995', url: 'https://www.microsoft.com/en-us/research/publication/a-critique-of-ansi-sql-isolation-levels/', note: 'Where "lost update" and "write skew" were named. Optional.', free: true },
]

/* ------------------------------------------------------------------ article */

export const article = {
  slug: 'isolation-levels',
  subject: 'DBMS',
  title: 'Transaction isolation levels in PostgreSQL and MySQL',
  dek: 'What each of the four SQL-standard levels allows, how PostgreSQL and MySQL (InnoDB) actually implement them, and how this comes up in a backend interview.',
  minutes: 14,
  reviewed: '18 Nov 2026',
  reviewer: 'R. Iyer',
  reviewerRole: 'Content team · ex-backend engineer, payments',
  versions: 'PostgreSQL 16, MySQL 8.0 (InnoDB)',
  helpful: 212,
  related: [
    { id: 'isolation-levels', title: 'Explain isolation levels and the anomaly each one prevents', difficulty: 'Medium' },
    { id: 'idempotent-post', title: 'Make POST /payouts safe to retry', difficulty: 'Medium' },
    { id: 'deadlock-conditions', title: 'Four conditions for deadlock, and how to break one', difficulty: 'Medium' },
    { id: 'index-when-not', title: 'When does adding an index make a query slower?', difficulty: 'Medium' },
  ],
}
