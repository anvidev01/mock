/** Library notes (full bodies) and external references, ported from src/data/library.ts. Body format: "## " headings, "- " bullets, ``` code fences, blank-line paragraphs. */

export interface ArticleSeed {
  slug: string; title: string; subject: string; summary: string; minutes: number; reviewedOn: string; reviewer: string; related: string[]; body: string
}

export const articleSeeds: ArticleSeed[] = [
  {
    slug: 'isolation-levels', title: 'Transaction isolation levels in PostgreSQL and MySQL', subject: 'DBMS', minutes: 14, reviewedOn: '2026-11-18', reviewer: 'R. Iyer',
    summary: 'The four SQL-standard levels, which anomaly each one allows, and where the two databases differ from the standard.',
    related: ['isolation-levels', 'idempotent-post', 'deadlock-conditions', 'index-when-not'],
    body: `## What isolation is for
Isolation decides what one transaction can see of another transaction that is running at the same time. Stronger isolation removes anomalies but costs throughput: more locking, more aborted transactions, or both.

## The anomalies
- Dirty read: you read a row another transaction wrote but has not committed. If it rolls back, you acted on data that never existed.
- Non-repeatable read: you read the same row twice in one transaction and get different values, because another transaction committed an update in between.
- Phantom read: you run the same range query twice and get a different set of rows, because another transaction inserted or deleted matching rows.
- Lost update: two transactions read the same value, both compute a new value from it, and the second write silently overwrites the first.

## Levels and what they allow
- Read Uncommitted: allows dirty reads, non-repeatable reads and phantoms.
- Read Committed: prevents dirty reads; still allows non-repeatable reads and phantoms.
- Repeatable Read: also prevents non-repeatable reads; the standard still allows phantoms.
- Serializable: the result must equal some serial order of the transactions.

## PostgreSQL specifics
PostgreSQL uses MVCC snapshots. The default is Read Committed, where each statement gets a fresh snapshot. Read Uncommitted behaves like Read Committed. Repeatable Read takes one snapshot for the whole transaction and so also prevents phantoms; a conflicting update fails with a serialization error that the application must retry. Serializable adds Serializable Snapshot Isolation, which detects dangerous read/write dependency cycles (write skew) and aborts one transaction.

## MySQL (InnoDB) specifics
InnoDB defaults to Repeatable Read. Plain SELECTs read from a consistent snapshot, while locking reads (SELECT ... FOR UPDATE) and writes see the latest committed data and take next-key (gap) locks, which is how InnoDB blocks phantoms for locking reads.

## Worked example: a lost debit
Two payout requests read a balance of 1000 and each debits 700. Under Read Committed, both can read 1000 and both write 300, so 1400 leaves an account that had 1000. Fixes: an atomic UPDATE accounts SET balance = balance - 700 WHERE id = $1 AND balance >= 700, a SELECT ... FOR UPDATE row lock, or Serializable with a retry loop.

## How interviewers ask this
Expect "what is the default level in the database you used?" followed by "what anomaly could still hit your project?". Tie the answer to a real write path such as payments or seat booking.

## Common wrong answers
- Saying Repeatable Read always allows phantoms: not true in PostgreSQL.
- Saying Serializable means transactions literally run one at a time: it only guarantees an equivalent result.
- Forgetting that the application must retry serialization failures.`,
  },
  {
    slug: 'btree-indexes', title: 'How a B-tree index is used (and when the planner ignores it)', subject: 'DBMS', minutes: 11, reviewedOn: '2026-11-02', reviewer: 'R. Iyer',
    summary: "Selectivity, composite index column order, index-only scans and why LIKE '%foo' cannot use the index.",
    related: ['index-when-not', 'idx-orders'],
    body: `## What the index stores
A B-tree index keeps the indexed values in sorted order, with pointers to the table rows. Lookups and range scans walk down a shallow tree (usually three or four levels) and then read leaf pages left to right.

## Selectivity decides whether it is used
The planner estimates how many rows a condition matches. If a filter matches a large share of the table, reading the table sequentially is cheaper than thousands of random index lookups, so the index is ignored. That is correct behaviour, not a bug.

## Composite index column order
An index on (canteen_id, created_at) serves WHERE canteen_id = 3 AND created_at > ..., and WHERE canteen_id = 3 alone, but not WHERE created_at > ... alone. Put equality columns first and the range column last.

## Index-only scans
If every column the query needs is in the index, PostgreSQL can skip the table, provided the visibility map says the pages are all-visible. Use INCLUDE (id, status) to carry payload columns without widening the key.

## When the index cannot help
- LIKE '%foo' has no fixed prefix, so there is no sorted range to scan. Use a trigram index instead.
- A function on the column, such as lower(email), needs an expression index on lower(email).
- Implicit casts between types can prevent a match.

## The cost side
Every INSERT, UPDATE of an indexed column, and DELETE must also maintain each index. Many indexes on a write-heavy table slow writes and use memory that hot data needs.`,
  },
  {
    slug: 'normalisation-3nf', title: 'Normalisation up to BCNF with one worked table', subject: 'DBMS', minutes: 9, reviewedOn: '2026-10-27', reviewer: 'S. Menon',
    summary: 'A canteen orders table taken from 1NF to BCNF, with the functional dependencies written out.',
    related: ['normal-forms'],
    body: `## The starting table
orders(order_id, item_id, qty, item_name, item_price, student_id, student_name, hostel, hostel_warden)

Key: (order_id, item_id).

## Functional dependencies
- order_id → student_id
- student_id → student_name, hostel
- hostel → hostel_warden
- item_id → item_name, item_price
- (order_id, item_id) → qty

## 1NF
Every column holds one atomic value and there are no repeating groups. Our table already satisfies this as long as an order with three items is three rows, not one row with a list.

## 2NF: remove partial dependencies
item_name depends on item_id alone, which is part of the key. Split it out: items(item_id, item_name, item_price). Likewise order_id → student_id moves to orders(order_id, student_id). What stays is order_items(order_id, item_id, qty).

## 3NF: remove transitive dependencies
In students(student_id, student_name, hostel, hostel_warden), the warden depends on hostel, not on the student. Split hostels(hostel, hostel_warden).

## BCNF
Every determinant must be a candidate key. A classic violation: a timetable where each teacher teaches one subject, but a (student, subject) pair determines the teacher. teacher → subject, and teacher is not a key. Decomposing fixes it but can lose a dependency, which is why 3NF is the usual practical target.

## What to say in an interview
Name the dependency before you split. Interviewers care more about you spotting "this column depends on only part of the key" than reciting definitions.`,
  },
  {
    slug: 'deadlocks', title: 'Deadlocks: the four Coffman conditions in practice', subject: 'OS', minutes: 8, reviewedOn: '2026-11-09', reviewer: 'A. Deshpande',
    summary: 'Lock ordering, timeouts and detection, with an example of two DB transactions deadlocking.',
    related: ['deadlock-conditions', 'isolation-levels'],
    body: `## The four conditions
A deadlock needs all four at once:
- Mutual exclusion: a resource is held by one thread at a time.
- Hold and wait: a thread holds one resource while waiting for another.
- No pre-emption: resources cannot be taken away forcibly.
- Circular wait: a cycle of threads, each waiting on the next.

Break any one and deadlock is impossible.

## Breaking circular wait with lock ordering
Give every lock a global order and always acquire in that order. Transferring money between accounts A and B: always lock the lower account id first, regardless of transfer direction.

## Breaking hold and wait
Acquire everything up front, or release what you hold before waiting. Simple, but it reduces concurrency.

## Timeouts and detection
Databases detect cycles in the wait-for graph and abort one transaction (PostgreSQL checks after deadlock_timeout, 1 s by default). Your code must catch the error and retry.

## A database example
Transaction 1 updates row 1 then row 2. Transaction 2 updates row 2 then row 1. Each holds a row lock the other needs. Sorting the ids before updating removes the cycle.

## Interview follow-ups
- Deadlock vs livelock vs starvation.
- Why a Java synchronized block on two objects in different orders can deadlock.
- How you would find a deadlock in production: thread dumps, database logs.`,
  },
  {
    slug: 'page-faults', title: 'Virtual memory and what happens on a page fault', subject: 'OS', minutes: 12, reviewedOn: '2026-11-09', reviewer: 'A. Deshpande',
    summary: 'Page tables, the TLB, minor vs major faults, and the questions interviewers chain after this one.',
    related: ['virtual-memory', 'process-thread'],
    body: `## Virtual addresses
Each process sees its own address space. The MMU translates virtual pages to physical frames using a page table set up by the kernel. This gives isolation between processes and lets memory be larger than RAM.

## The TLB
Walking a multi-level page table on every access would be slow, so recent translations are cached in the TLB. A TLB miss walks the table; it is not a page fault.

## What happens on a page fault
- The MMU finds no valid page-table entry and traps into the kernel.
- The kernel checks the address is legal for the process. If not, the process gets a segmentation fault.
- If legal, the kernel finds a free frame, evicting a victim page if needed (writing it back if dirty).
- It loads the page from disk or swap, or zero-fills it for a new allocation.
- It updates the page-table entry and restarts the faulting instruction.

## Minor vs major faults
A minor fault needs no disk I/O: the page is already in memory (for example in the page cache or shared with another process). A major fault reads from disk and costs milliseconds.

## Chained questions
- What is thrashing? The working set exceeds RAM and the system spends its time paging.
- What does copy-on-write after fork() do? Pages are shared read-only until one side writes, which faults and copies.
- Why are huge pages useful? Fewer TLB entries cover more memory.`,
  },
  {
    slug: 'process-vs-thread', title: 'Processes, threads and what they share', subject: 'OS', minutes: 6, reviewedOn: '2026-10-14', reviewer: 'A. Deshpande',
    summary: 'Address space, stacks, file descriptors; why a thread crash can take down the process.',
    related: ['process-thread'],
    body: `## The short answer
A process is a running program with its own address space and resources. A thread is a unit of execution inside a process. All threads of a process share its memory.

## Shared between threads
- Code, heap and global data.
- Open file descriptors and sockets.
- Signal handlers and the current working directory.

## Private to each thread
- Stack.
- Registers and program counter.
- Thread-local storage.

## Consequences
- Threads communicate cheaply through shared memory, but need locks to avoid races.
- A thread that corrupts memory or dereferences a bad pointer takes the whole process down.
- Switching between threads of one process is cheaper than switching processes because the address space (and often the TLB contents) stays the same.

## When to pick which
Processes give isolation: a crash in one worker does not kill the others, which is why browsers put tabs in separate processes. Threads give cheap sharing for CPU-parallel work inside one service.`,
  },
  {
    slug: 'tcp-handshake', title: 'TCP connection setup and teardown', subject: 'CN', minutes: 7, reviewedOn: '2026-10-21', reviewer: 'S. Menon',
    summary: 'Three-way handshake, TIME_WAIT, and what a SYN flood exploits.',
    related: ['tcp-handshake', 'url-enter'],
    body: `## The handshake
- Client sends SYN with its initial sequence number x.
- Server replies SYN-ACK: its own sequence number y and acknowledgement x+1.
- Client sends ACK y+1. Both sides now know the other's starting sequence number.

## Why not two steps
With two steps the server never learns that the client received its sequence number. Worse, a delayed duplicate SYN from an old connection would make the server open a connection the client never wanted. The third message lets the client reject stale attempts.

## Teardown
Each direction is closed separately with FIN and ACK, so a normal close takes four segments. The side that closes first enters TIME_WAIT for twice the maximum segment lifetime so that late packets from the old connection are not mistaken for a new one.

## SYN floods
An attacker sends many SYNs and never completes the handshake, filling the server's half-open connection queue. SYN cookies encode the connection state in the sequence number so the server need not store anything until the final ACK arrives.`,
  },
  {
    slug: 'https-request', title: 'One HTTPS request, end to end', subject: 'CN', minutes: 13, reviewedOn: '2026-10-30', reviewer: 'S. Menon',
    summary: 'DNS, TCP, TLS 1.3, HTTP/2, and which parts a backend engineer is expected to explain in detail.',
    related: ['url-enter', 'tcp-handshake', 'rest-status'],
    body: `## 1. DNS
The browser checks its cache, then the OS resolver, then a recursive resolver, which walks root, TLD and authoritative servers. The answer carries a TTL that controls caching.

## 2. TCP
A three-way handshake to port 443. With HTTP/3 this step is replaced by QUIC over UDP.

## 3. TLS 1.3
- ClientHello offers cipher suites and a key share.
- The server replies with its key share, certificate and a signature proving it holds the private key.
- Both derive session keys; application data can flow after one round trip.

The browser validates the certificate chain against trusted roots and checks the hostname.

## 4. HTTP
HTTP/2 multiplexes many requests over one connection with compressed headers. The request reaches a load balancer, which often terminates TLS and forwards to an application server.

## 5. The backend
Routing, authentication, a database or cache read, and a response with status code, headers (Cache-Control, Set-Cookie) and body.

## What backend interviewers dig into
- Where TLS terminates and whether traffic is encrypted behind the load balancer.
- Connection reuse and keep-alive.
- Caching layers: browser, CDN, application cache.
- What changes when the response is a redirect or a 304.`,
  },
  {
    slug: 'lru-cache', title: 'LRU cache: hash map plus doubly linked list', subject: 'DSA', minutes: 8, reviewedOn: '2026-11-25', reviewer: 'K. Bhat',
    summary: 'Why both structures are needed, sentinel nodes, and the follow-up about thread safety.',
    related: ['lru-cache'],
    body: `## Why two structures
A hash map gives O(1) lookup but no order. A doubly linked list keeps recency order and can unlink a node in O(1) if you already have the node. Store list nodes as map values and you get both.

## Operations
- get(key): look up the node; if missing return -1. Otherwise move it to the front and return its value.
- put(key, value): if present, update and move to front. Otherwise create a node at the front and add it to the map. If size exceeds capacity, remove the node before the tail sentinel and delete its key from the map.

## Sentinels
Dummy head and tail nodes mean the list is never empty, so insert and remove need no null checks.

\`\`\`
class LRUCache {
  constructor(capacity) {
    this.cap = capacity
    this.map = new Map()
  }
  get(key) {
    if (!this.map.has(key)) return -1
    const v = this.map.get(key)
    this.map.delete(key)
    this.map.set(key, v)
    return v
  }
  put(key, value) {
    this.map.delete(key)
    this.map.set(key, value)
    if (this.map.size > this.cap) this.map.delete(this.map.keys().next().value)
  }
}
\`\`\`

The JavaScript Map keeps insertion order, so this short version works; interviewers usually still want you to explain the linked-list version.

## Follow-ups
- Thread safety: one lock around both structures, or segment the cache by key hash.
- LFU instead of LRU: frequency buckets, each with its own list.`,
  },
  {
    slug: 'bfs-grids', title: 'Multi-source BFS on grids', subject: 'DSA', minutes: 7, reviewedOn: '2026-11-12', reviewer: 'K. Bhat',
    summary: 'Rotting oranges, walls and gates, and how to spot that a problem wants BFS levels.',
    related: ['rotting-oranges', 'word-ladder'],
    body: `## The signal
"Minimum number of steps", "minutes until everything is reached", or "distance to the nearest X" on an unweighted grid means BFS, because BFS visits cells in order of distance.

## Multi-source BFS
Instead of running BFS from each source, push every source into the queue at the start with distance 0. The BFS then expands from all of them at once, and each cell gets its distance to the nearest source. Total cost is O(rows × cols).

## Rotting oranges
- Push every rotten orange; count fresh ones.
- Process the queue level by level; each level is one minute.
- When a fresh neighbour rots, decrement the fresh count and push it.
- At the end, if fresh > 0 return -1, otherwise the number of levels processed.

## Pitfalls
- Mark cells visited when you push them, not when you pop them, or cells are queued twice.
- Do not count a final empty level as a minute.
- Use a direction array [[1,0],[-1,0],[0,1],[0,-1]] and bounds checks.`,
  },
  {
    slug: 'solid-with-examples', title: 'SOLID, with examples small enough to say out loud', subject: 'OOP', minutes: 10, reviewedOn: '2026-10-05', reviewer: 'K. Bhat',
    summary: 'Each principle in one paragraph and one short example. Skips the parts interviewers rarely ask.',
    related: ['oop-composition', 'parking-lot', 'equals-hashcode'],
    body: `## Single responsibility
A class should have one reason to change. An InvoiceService that computes totals, renders PDFs and sends email changes for three different teams. Split rendering and sending out.

## Open/closed
Add behaviour by adding code, not by editing a growing if/else. A PaymentMethod interface with UpiPayment and CardPayment lets you add WalletPayment without touching checkout.

## Liskov substitution
A subclass must work wherever the parent is expected. The classic failure is Square extending Rectangle: setting width on a Square also changes height, so code written for Rectangle breaks.

## Interface segregation
Prefer small interfaces. A Printer interface with print, scan and fax forces a simple printer to stub out methods it cannot support.

## Dependency inversion
High-level code depends on abstractions, not concrete classes. OrderService takes a Notifier interface; production passes an SmsNotifier, tests pass a fake.

\`\`\`
interface Notifier { void send(String userId, String msg); }
class OrderService {
  private final Notifier notifier;
  OrderService(Notifier n) { this.notifier = n; }
}
\`\`\`

## How to use this in an interview
Pick two principles and show one place in your own project where following or breaking them mattered.`,
  },
  {
    slug: 'idempotency-keys', title: 'Idempotency keys for payment APIs', subject: 'Backend', minutes: 9, reviewedOn: '2026-11-28', reviewer: 'R. Iyer',
    summary: 'Storing the key and response, handling concurrent retries, and when to return 409.',
    related: ['idempotent-post', 'isolation-levels'],
    body: `## The problem
A client sends POST /payouts, the network times out, and the client retries. Without protection the payout happens twice.

## The pattern
- The client generates a unique Idempotency-Key per logical operation and sends it on every retry.
- The server stores (key, user, request hash, status, response) with a unique constraint on (user, key).
- First request: insert the key as "in progress", do the work, store the response.
- Retry with the same key and the same body: return the stored response without repeating the work.
- Same key with a different body: reject with 422, because the client is misusing the key.

## Concurrent retries
Two identical requests can arrive at once. The unique constraint makes one insert win; the other sees the "in progress" row and returns 409 Conflict (or waits and then returns the stored result).

## Expiry
Keep keys for a bounded time, such as 24 hours, and document it.

## Interview follow-ups
- Why not just check "does a payout with this amount exist?": two legitimate identical payouts are possible.
- Where does the key live if the work spans services? Pass it downstream so each step is idempotent too.`,
  },
  {
    slug: 'redis-rate-limiting', title: 'Rate limiting with Redis: fixed and sliding windows', subject: 'Backend', minutes: 10, reviewedOn: '2026-11-16', reviewer: 'R. Iyer',
    summary: 'INCR + EXPIRE, sorted-set sliding window, and why the check and increment must be atomic.',
    related: ['rate-limit'],
    body: `## Fixed window
Key rl:{user}:{minute}. INCR it; if the result is 1, set EXPIRE 60. Reject when the count exceeds the limit. Simple and cheap, but a user can send double the limit across a window boundary.

## Sliding window log
A sorted set per user with timestamps as scores:
- ZREMRANGEBYSCORE to drop entries older than the window.
- ZCARD to count what remains.
- ZADD the new request if under the limit.

Accurate, but memory grows with the limit.

## Sliding window counter
Weight the previous fixed window's count by how much of it overlaps the sliding window. Good accuracy at fixed-window cost.

## Token bucket
Store tokens and last refill time; refill on each request based on elapsed time. Allows short bursts up to the bucket size.

## Atomicity
Check-then-increment from the application is a race: two requests both see 9 of 10. Use a Lua script, or INCR first and compare the returned value, so the decision is made inside Redis in one step.

## What to return
HTTP 429 with a Retry-After header.`,
  },
  {
    slug: 'fresher-system-design', title: 'System design for freshers: what is actually expected', subject: 'System design', minutes: 15, reviewedOn: '2026-12-01', reviewer: 'K. Bhat',
    summary: 'Requirements, a rough estimate, one diagram, one deep dive. Where SDE-1 candidates lose marks.',
    related: ['url-shortener', 'notification-svc', 'rate-limit'],
    body: `## What the round checks
For SDE-1, interviewers want structured thinking, sensible defaults and honesty about trade-offs. Nobody expects a distributed-systems expert.

## A structure that works
- Requirements: two or three functional ones, plus scale and latency targets. Ask; do not assume.
- Estimate: requests per second, storage per year. Round aggressively.
- API: a few endpoints with request and response shapes.
- Data model: tables or documents and the key access patterns.
- Diagram: client, load balancer, stateless app servers, database, cache, queue if needed.
- Deep dive: pick the hardest part and go one level deeper.

## Worked numbers: URL shortener
1,200 writes/s is about 100 million new links a day. At about 500 bytes each, that is roughly 50 GB a day and 90 TB over five years, so storage needs partitioning. Reads are typically 10 to 100 times writes, so cache hot short codes.

## Where candidates lose marks
- Drawing boxes without saying what each one does.
- Adding Kafka, microservices and sharding before any number justifies them.
- Not saying what happens when a component fails.
- Ignoring idempotency on write paths that can be retried.`,
  },
  {
    slug: 'star-for-freshers', title: 'STAR answers when your only experience is college projects', subject: 'Interviews', minutes: 6, reviewedOn: '2026-11-19', reviewer: 'S. Menon',
    summary: 'How to pick stories from projects, fests and the internship without overclaiming.',
    related: ['conflict-teammate', 'failure', 'why-us-service'],
    body: `## The format
- Situation: one sentence of context.
- Task: what you specifically were responsible for.
- Action: what you did, in the first person. This should be most of the answer.
- Result: what changed, with a number if you have one, and what you learned.

## Where freshers find stories
- Team projects: a disagreement about the stack, a teammate who stopped contributing, a demo that broke the night before.
- Internships: a bug you tracked down, a review comment that changed how you work.
- Fests and clubs: deadlines, budgets, coordinating people who did not report to you.

## Avoid overclaiming
Say "I" for what you did and "we" for the team. Interviewers ask follow-ups; a story you cannot defend in detail costs more than a smaller honest one.

## Prepare a set
Have five stories ready: a conflict, a failure, a tight deadline, leading without authority, and something you are proud of. Most behavioural questions map onto one of them.

## Timing
Aim for 60 to 90 seconds, then stop and let the interviewer ask.`,
  },
]

export const librarySeedRefs = [
  { title: 'PostgreSQL documentation, ch. 13: Concurrency Control', subject: 'DBMS', kind: 'Official docs', source: 'postgresql.org', url: 'https://www.postgresql.org/docs/current/mvcc.html', note: 'The source for how PostgreSQL implements each isolation level. Read 13.2.', free: true },
  { title: 'MySQL 8.0 Reference: InnoDB Transaction Isolation Levels', subject: 'DBMS', kind: 'Official docs', source: 'dev.mysql.com', url: 'https://dev.mysql.com/doc/refman/8.0/en/innodb-transaction-isolation-levels.html', note: 'Explains gap locks and consistent reads in REPEATABLE READ.', free: true },
  { title: 'Database System Concepts (Silberschatz, Korth, Sudarshan)', subject: 'DBMS', kind: 'Book', source: 'McGraw Hill, 7th ed.', url: 'https://db-book.com/', note: 'The usual university text. Chapters 17–18 for transactions.', free: false },
  { title: 'Operating Systems: Three Easy Pieces', subject: 'OS', kind: 'Book', source: 'Arpaci-Dusseau', url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/', note: 'Free online. The virtualisation and concurrency parts cover most interview OS questions.', free: true },
  { title: 'NPTEL: Operating Systems', subject: 'OS', kind: 'Lecture series', source: 'nptel.ac.in', url: 'https://nptel.ac.in/', note: 'Useful if you prefer lectures.', free: true },
  { title: 'Computer Networking: A Top-Down Approach', subject: 'CN', kind: 'Book', source: 'Kurose & Ross', url: 'https://gaia.cs.umass.edu/kurose_ross/', note: 'Chapters 2–3 are enough for most SDE-1 rounds.', free: false },
  { title: 'MDN: An overview of HTTP', subject: 'CN', kind: 'Official docs', source: 'developer.mozilla.org', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', note: 'Short and accurate. Status codes reference is also here.', free: true },
  { title: 'Redis docs: INCR pattern for rate limiting', subject: 'Backend', kind: 'Official docs', source: 'redis.io', url: 'https://redis.io/docs/latest/commands/incr/', note: 'Read the "Pattern: Rate limiter" section.', free: true },
  { title: 'Designing Data-Intensive Applications', subject: 'System design', kind: 'Book', source: "Kleppmann, O'Reilly", url: 'https://dataintensive.net/', note: 'More than you need for SDE-1. Chapter 7 (Transactions) is worth it now.', free: false },
  { title: 'A Critique of ANSI SQL Isolation Levels', subject: 'DBMS', kind: 'Paper', source: 'Berenson et al., 1995', url: 'https://www.microsoft.com/en-us/research/publication/a-critique-of-ansi-sql-isolation-levels/', note: 'Where "lost update" and "write skew" were named. Optional.', free: true },
]
