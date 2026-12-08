/** Question bank and coding workspace mock data. */

export type Subject = 'DSA' | 'OOP' | 'DBMS' | 'OS' | 'CN' | 'Backend' | 'System design' | 'HR' | 'Behavioural'
export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export type QType = 'Conceptual' | 'Coding' | 'Scenario' | 'Behavioural'
export type CompanyType = 'Product' | 'Service' | 'Fintech' | 'Startup'
export type QStatus = 'new' | 'attempted' | 'weak' | 'solved'

export interface Question {
  id: string
  title: string
  subject: Subject
  difficulty: Difficulty
  type: QType
  companies: CompanyType[]
  tags: string[]
  status: QStatus
  /** share of Mocklingo attempts rated acceptable, coding: tests passed */
  acceptance: number
  bookmarked: boolean
  /** matches one of the candidate's measured gaps */
  gap?: boolean
  lastScore?: number
  outline?: string[]
}

export const subjects: Subject[] = ['DSA', 'OOP', 'DBMS', 'OS', 'CN', 'Backend', 'System design', 'HR', 'Behavioural']

export const questions: Question[] = [
  { id: 'lru-cache', title: 'Design an LRU cache with O(1) get and put', subject: 'DSA', difficulty: 'Medium', type: 'Coding', companies: ['Product', 'Fintech'], tags: ['hash map', 'linked list'], status: 'attempted', acceptance: 41, bookmarked: true, gap: true, lastScore: 55 },
  { id: 'two-sum-sorted', title: 'Pair with target sum in a sorted array', subject: 'DSA', difficulty: 'Easy', type: 'Coding', companies: ['Service', 'Product'], tags: ['two pointers'], status: 'solved', acceptance: 78, bookmarked: false },
  { id: 'merge-intervals', title: 'Merge overlapping pickup slots', subject: 'DSA', difficulty: 'Medium', type: 'Coding', companies: ['Product', 'Startup'], tags: ['sorting', 'intervals'], status: 'new', acceptance: 52, bookmarked: false, gap: true },
  { id: 'kth-largest', title: 'Kth largest element in a stream', subject: 'DSA', difficulty: 'Medium', type: 'Coding', companies: ['Product'], tags: ['heap'], status: 'weak', acceptance: 47, bookmarked: false, gap: true, lastScore: 38 },
  { id: 'rotting-oranges', title: 'Minimum minutes until all oranges rot', subject: 'DSA', difficulty: 'Medium', type: 'Coding', companies: ['Product', 'Service'], tags: ['BFS', 'grid'], status: 'new', acceptance: 49, bookmarked: false },
  { id: 'word-ladder', title: 'Word ladder: shortest transformation length', subject: 'DSA', difficulty: 'Hard', type: 'Coding', companies: ['Product'], tags: ['BFS', 'strings'], status: 'new', acceptance: 29, bookmarked: false },
  { id: 'isolation-levels', title: 'Explain isolation levels and the anomaly each one prevents', subject: 'DBMS', difficulty: 'Medium', type: 'Conceptual', companies: ['Product', 'Fintech'], tags: ['transactions'], status: 'weak', acceptance: 34, bookmarked: true, gap: true, lastScore: 41,
    outline: ['Define dirty read, non-repeatable read, phantom', 'Map each level to what it prevents (SQL standard)', 'Mention PostgreSQL default is Read Committed, InnoDB default is Repeatable Read', 'One concrete example: two payouts debiting the same balance'] },
  { id: 'index-when-not', title: 'When does adding an index make a query slower?', subject: 'DBMS', difficulty: 'Medium', type: 'Conceptual', companies: ['Product', 'Fintech'], tags: ['indexing'], status: 'new', acceptance: 44, bookmarked: false, gap: true,
    outline: ['Write amplification on INSERT/UPDATE', 'Low selectivity: planner may still scan', 'Index on a function of the column not used unless it matches', 'Composite index column order'] },
  { id: 'normal-forms', title: 'Normalise this order table to 3NF', subject: 'DBMS', difficulty: 'Easy', type: 'Scenario', companies: ['Service'], tags: ['normalisation'], status: 'attempted', acceptance: 63, bookmarked: false, lastScore: 66,
    outline: ['Identify functional dependencies', 'Remove partial dependency (2NF)', 'Remove transitive dependency (3NF)'] },
  { id: 'process-thread', title: 'Process vs thread: what is shared and what is not', subject: 'OS', difficulty: 'Easy', type: 'Conceptual', companies: ['Service', 'Product'], tags: ['concurrency'], status: 'attempted', acceptance: 69, bookmarked: false, gap: true, lastScore: 52,
    outline: ['Shared: heap, code, open files', 'Per thread: stack, registers, program counter', 'Context switch cost difference'] },
  { id: 'deadlock-conditions', title: 'Four conditions for deadlock, and how to break one', subject: 'OS', difficulty: 'Medium', type: 'Conceptual', companies: ['Service', 'Product'], tags: ['deadlock'], status: 'weak', acceptance: 51, bookmarked: true, gap: true, lastScore: 35,
    outline: ['Mutual exclusion, hold and wait, no pre-emption, circular wait', 'Lock ordering breaks circular wait', 'Example from a DB: two transactions updating rows in opposite order'] },
  { id: 'virtual-memory', title: 'What happens on a page fault?', subject: 'OS', difficulty: 'Medium', type: 'Conceptual', companies: ['Product'], tags: ['memory'], status: 'new', acceptance: 38, bookmarked: false, gap: true,
    outline: ['MMU finds no valid PTE, traps to kernel', 'Kernel finds page on disk or allocates', 'Possibly evicts a victim page', 'Updates PTE, restarts the instruction'] },
  { id: 'tcp-handshake', title: 'Why does TCP need a three-way handshake and not two?', subject: 'CN', difficulty: 'Easy', type: 'Conceptual', companies: ['Service', 'Product'], tags: ['TCP'], status: 'solved', acceptance: 72, bookmarked: false,
    outline: ['Both sides must confirm the other\'s initial sequence number', 'Two-way cannot reject stale duplicate SYNs'] },
  { id: 'url-enter', title: 'What happens when you type a URL and press Enter', subject: 'CN', difficulty: 'Medium', type: 'Scenario', companies: ['Product', 'Service', 'Startup'], tags: ['DNS', 'HTTP'], status: 'attempted', acceptance: 58, bookmarked: false, lastScore: 61,
    outline: ['DNS resolution and caching layers', 'TCP + TLS handshake', 'HTTP request, server, response', 'Rendering is optional for a backend role'] },
  { id: 'oop-composition', title: 'Composition over inheritance: give a case from your own project', subject: 'OOP', difficulty: 'Medium', type: 'Conceptual', companies: ['Product'], tags: ['design'], status: 'new', acceptance: 55, bookmarked: false,
    outline: ['Inheritance couples to the parent\'s implementation', 'Composition swaps behaviour at runtime', 'Example: notification sender in QuickBite'] },
  { id: 'equals-hashcode', title: 'equals() and hashCode(): what breaks if you override only one', subject: 'OOP', difficulty: 'Easy', type: 'Conceptual', companies: ['Service', 'Fintech'], tags: ['Java'], status: 'solved', acceptance: 66, bookmarked: false,
    outline: ['Equal objects must have equal hash codes', 'HashMap lookups miss if hashCode differs', 'Use the same fields in both'] },
  { id: 'parking-lot', title: 'Model a parking lot: classes and relationships', subject: 'OOP', difficulty: 'Medium', type: 'Scenario', companies: ['Product', 'Service'], tags: ['LLD'], status: 'new', acceptance: 46, bookmarked: false,
    outline: ['Entities: Lot, Level, Spot, Vehicle, Ticket', 'Spot type vs vehicle type', 'Where does pricing logic live?'] },
  { id: 'idempotent-post', title: 'Make POST /payouts safe to retry', subject: 'Backend', difficulty: 'Medium', type: 'Scenario', companies: ['Fintech', 'Product'], tags: ['idempotency', 'APIs'], status: 'new', acceptance: 37, bookmarked: true, gap: true,
    outline: ['Client sends Idempotency-Key header', 'Store key + response with a unique constraint', 'Same key returns stored response, different body returns 422'] },
  { id: 'rate-limit', title: 'Rate-limit order creation per user with Redis', subject: 'Backend', difficulty: 'Medium', type: 'Scenario', companies: ['Startup', 'Product'], tags: ['Redis', 'rate limiting'], status: 'attempted', acceptance: 53, bookmarked: false, lastScore: 64,
    outline: ['Fixed window with INCR + EXPIRE', 'Sliding window with a sorted set', 'Atomicity: Lua script or MULTI'] },
  { id: 'rest-status', title: '401 vs 403, and 400 vs 422', subject: 'Backend', difficulty: 'Easy', type: 'Conceptual', companies: ['Service', 'Startup'], tags: ['HTTP'], status: 'solved', acceptance: 74, bookmarked: false,
    outline: ['401: not authenticated, 403: authenticated but not allowed', '400: malformed, 422: well-formed but fails validation'] },
  { id: 'url-shortener', title: 'Design a URL shortener for 1,200 writes/sec', subject: 'System design', difficulty: 'Medium', type: 'Scenario', companies: ['Product'], tags: ['fresher SD'], status: 'new', acceptance: 33, bookmarked: false, gap: true,
    outline: ['Key generation: base62 counter vs hash', 'Read-heavy: cache hot keys', 'Storage estimate for 5 years'] },
  { id: 'notification-svc', title: 'Design the order-ready notification for a canteen app', subject: 'System design', difficulty: 'Easy', type: 'Scenario', companies: ['Startup'], tags: ['queues'], status: 'attempted', acceptance: 48, bookmarked: false, gap: true, lastScore: 44,
    outline: ['Push vs SMS fallback', 'Queue between order service and sender', 'At-least-once delivery means duplicates: dedupe on order id'] },
  { id: 'why-us-service', title: 'Why a service company, when your resume says backend product?', subject: 'HR', difficulty: 'Easy', type: 'Behavioural', companies: ['Service'], tags: ['motivation'], status: 'new', acceptance: 61, bookmarked: false,
    outline: ['Be honest about what you want from the first two years', 'Name the training programme or domain', 'Do not criticise product companies'] },
  { id: 'relocation-bond', title: 'Are you okay with relocation and a 2-year service agreement?', subject: 'HR', difficulty: 'Easy', type: 'Behavioural', companies: ['Service'], tags: ['logistics'], status: 'solved', acceptance: 80, bookmarked: false,
    outline: ['Answer directly', 'Ask a clarifying question if needed'] },
  { id: 'conflict-teammate', title: 'Tell me about a disagreement with a teammate on a technical choice', subject: 'Behavioural', difficulty: 'Medium', type: 'Behavioural', companies: ['Product', 'Startup'], tags: ['STAR'], status: 'attempted', acceptance: 57, bookmarked: false, lastScore: 69,
    outline: ['Situation in one sentence', 'What each of you proposed and why', 'How it was decided; what you would do differently'] },
  { id: 'failure', title: 'Describe something you built that did not work the first time', subject: 'Behavioural', difficulty: 'Easy', type: 'Behavioural', companies: ['Product', 'Service', 'Startup'], tags: ['STAR'], status: 'new', acceptance: 64, bookmarked: false,
    outline: ['Pick a real technical failure', 'How you found the cause', 'What you changed after'] },
]

/* ------------------------------------------------------------------ coding problem */

export const lruProblem = {
  id: 'lru-cache',
  title: 'LRU cache with O(1) get and put',
  difficulty: 'Medium' as Difficulty,
  tags: ['hash map', 'doubly linked list', 'design'],
  asked: 'Asked in 14 Mocklingo backend interviews this month',
  statement: [
    'Design a data structure that behaves like a Least Recently Used (LRU) cache with a fixed capacity.',
    'Implement the class LRUCache: LRUCache(int capacity) initialises the cache. int get(int key) returns the value for key if present, otherwise -1. void put(int key, int value) inserts or updates the value. If the insert makes the size exceed capacity, evict the least recently used key first.',
    'Both get and put must run in O(1) average time. A get counts as a use.',
  ],
  examples: [
    {
      input: 'ops  = ["LRUCache","put","put","get","put","get","put","get","get","get"]\nargs = [[2],[1,1],[2,2],[1],[3,3],[2],[4,4],[1],[3],[4]]',
      output: '[null,null,null,1,null,-1,null,-1,3,4]',
      explain: 'put(3,3) evicts key 2 because key 1 was used more recently by get(1). put(4,4) then evicts key 1.',
    },
  ],
  constraints: ['1 ≤ capacity ≤ 3000', '0 ≤ key ≤ 10⁴', '0 ≤ value ≤ 10⁵', 'At most 2 × 10⁵ calls to get and put'],
  hints: [
    'A hash map gives O(1) lookup, but it does not remember order. What structure lets you move an item to the front and remove from the back in O(1)?',
    'A doubly linked list can unlink a node in O(1) if you already hold a pointer to it. Store the node, not the value, in the map.',
    'Use two sentinel nodes (head and tail) so you never special-case an empty list. On get: unlink and insert after head. On put over capacity: remove tail.prev and delete its key from the map.',
  ],
  starter: {
    java: `class LRUCache {
    private final int capacity;

    public LRUCache(int capacity) {
        this.capacity = capacity;
    }

    public int get(int key) {
        return -1;
    }

    public void put(int key, int value) {

    }
}`,
    cpp: `class LRUCache {
public:
    LRUCache(int capacity) {

    }

    int get(int key) {
        return -1;
    }

    void put(int key, int value) {

    }
};`,
    python: `class LRUCache:

    def __init__(self, capacity: int):
        self.capacity = capacity

    def get(self, key: int) -> int:
        return -1

    def put(self, key: int, value: int) -> None:
        pass`,
    javascript: `class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
  }

  get(key) {
    return -1;
  }

  put(key, value) {

  }
}`,
  } as Record<string, string>,
  tests: [
    { name: 'Example 1', input: 'capacity=2, 10 ops', expected: '[null,null,null,1,null,-1,null,-1,3,4]' },
    { name: 'Update existing key', input: 'capacity=2, put(1,1) put(1,5) get(1)', expected: '[null,null,null,5]' },
    { name: 'Capacity 1', input: 'capacity=1, put(2,1) get(2) put(3,2) get(2) get(3)', expected: '[null,null,1,null,-1,2]' },
    { name: 'get refreshes recency', input: 'capacity=2, 7 ops', expected: '[null,null,null,1,null,-1,1]' },
  ],
  hiddenTests: 38,
}
