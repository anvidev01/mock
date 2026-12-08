/** Practice bank content, ported from src/data/practice.ts (titles, tags, outlines) plus the two coding problems. */

export interface PracticeSeed {
  slug: string; title: string; subject: string; difficulty: 'easy' | 'medium' | 'hard'
  type: 'Conceptual' | 'Coding' | 'Scenario' | 'Behavioural'; companies: string[]; tags: string[]; outline: string[]
}

const q = (slug: string, title: string, subject: string, difficulty: PracticeSeed['difficulty'], type: PracticeSeed['type'], companies: string[], tags: string[], outline: string[] = []): PracticeSeed =>
  ({ slug, title, subject, difficulty, type, companies, tags, outline })

export const practiceQuestions: PracticeSeed[] = [
  q('lru-cache', 'Design an LRU cache with O(1) get and put', 'DSA', 'medium', 'Coding', ['Product', 'Fintech'], ['hash map', 'linked list'],
    ['Hash map from key to list node', 'Doubly linked list ordered by recency', 'Sentinel head and tail nodes', 'Evict tail.prev when over capacity']),
  q('two-sum-sorted', 'Pair with target sum in a sorted array', 'DSA', 'easy', 'Coding', ['Service', 'Product'], ['two pointers'],
    ['Left and right pointers', 'Move left when sum is small, right when large', 'O(n) time, O(1) space']),
  q('merge-intervals', 'Merge overlapping pickup slots', 'DSA', 'medium', 'Coding', ['Product', 'Startup'], ['sorting', 'intervals'],
    ['Sort by start', 'Extend the last merged interval while it overlaps', 'O(n log n) for the sort']),
  q('kth-largest', 'Kth largest element in a stream', 'DSA', 'medium', 'Coding', ['Product'], ['heap'],
    ['Min-heap of size k', 'Push, then pop if size exceeds k', 'Top of heap is the answer']),
  q('rotting-oranges', 'Minimum minutes until all oranges rot', 'DSA', 'medium', 'Coding', ['Product', 'Service'], ['BFS', 'grid'],
    ['Multi-source BFS from every rotten orange', 'Count BFS levels as minutes', 'Return -1 if a fresh orange is unreachable']),
  q('word-ladder', 'Word ladder: shortest transformation length', 'DSA', 'hard', 'Coding', ['Product'], ['BFS', 'strings'],
    ['BFS over words, edges differ by one letter', 'Wildcard buckets like h*t to find neighbours fast', 'Bidirectional BFS as an optimisation']),
  q('idx-orders', 'Make the kitchen dashboard query an Index Only Scan', 'DBMS', 'medium', 'Coding', ['Product', 'Startup'], ['indexing', 'SQL'],
    ['Equality column first, range column second', 'INCLUDE the selected columns to avoid heap fetches', 'Verify with EXPLAIN (ANALYZE, BUFFERS)']),
  q('isolation-levels', 'Explain isolation levels and the anomaly each one prevents', 'DBMS', 'medium', 'Conceptual', ['Product', 'Fintech'], ['transactions'],
    ['Define dirty read, non-repeatable read, phantom', 'Map each level to what it prevents (SQL standard)', 'Mention PostgreSQL default is Read Committed, InnoDB default is Repeatable Read', 'One concrete example: two payouts debiting the same balance']),
  q('index-when-not', 'When does adding an index make a query slower?', 'DBMS', 'medium', 'Conceptual', ['Product', 'Fintech'], ['indexing'],
    ['Write amplification on INSERT/UPDATE', 'Low selectivity: planner may still scan', 'Index on a function of the column not used unless it matches', 'Composite index column order']),
  q('normal-forms', 'Normalise this order table to 3NF', 'DBMS', 'easy', 'Scenario', ['Service'], ['normalisation'],
    ['Identify functional dependencies', 'Remove partial dependency (2NF)', 'Remove transitive dependency (3NF)']),
  q('process-thread', 'Process vs thread: what is shared and what is not', 'OS', 'easy', 'Conceptual', ['Service', 'Product'], ['concurrency'],
    ['Shared: heap, code, open files', 'Per thread: stack, registers, program counter', 'Context switch cost difference']),
  q('deadlock-conditions', 'Four conditions for deadlock, and how to break one', 'OS', 'medium', 'Conceptual', ['Service', 'Product'], ['deadlock'],
    ['Mutual exclusion, hold and wait, no pre-emption, circular wait', 'Lock ordering breaks circular wait', 'Example from a DB: two transactions updating rows in opposite order']),
  q('virtual-memory', 'What happens on a page fault?', 'OS', 'medium', 'Conceptual', ['Product'], ['memory'],
    ['MMU finds no valid PTE, traps to kernel', 'Kernel finds page on disk or allocates', 'Possibly evicts a victim page', 'Updates PTE, restarts the instruction']),
  q('tcp-handshake', 'Why does TCP need a three-way handshake and not two?', 'CN', 'easy', 'Conceptual', ['Service', 'Product'], ['TCP'],
    ["Both sides must confirm the other's initial sequence number", 'Two-way cannot reject stale duplicate SYNs']),
  q('url-enter', 'What happens when you type a URL and press Enter', 'CN', 'medium', 'Scenario', ['Product', 'Service', 'Startup'], ['DNS', 'HTTP'],
    ['DNS resolution and caching layers', 'TCP + TLS handshake', 'HTTP request, server, response', 'Rendering is optional for a backend role']),
  q('oop-composition', 'Composition over inheritance: give a case from your own project', 'OOP', 'medium', 'Conceptual', ['Product'], ['design'],
    ["Inheritance couples to the parent's implementation", 'Composition swaps behaviour at runtime', 'Example: a notification sender with pluggable channels']),
  q('equals-hashcode', 'equals() and hashCode(): what breaks if you override only one', 'OOP', 'easy', 'Conceptual', ['Service', 'Fintech'], ['Java'],
    ['Equal objects must have equal hash codes', 'HashMap lookups miss if hashCode differs', 'Use the same fields in both']),
  q('parking-lot', 'Model a parking lot: classes and relationships', 'OOP', 'medium', 'Scenario', ['Product', 'Service'], ['LLD'],
    ['Entities: Lot, Level, Spot, Vehicle, Ticket', 'Spot type vs vehicle type', 'Where does pricing logic live?']),
  q('idempotent-post', 'Make POST /payouts safe to retry', 'Backend', 'medium', 'Scenario', ['Fintech', 'Product'], ['idempotency', 'APIs'],
    ['Client sends Idempotency-Key header', 'Store key + response with a unique constraint', 'Same key returns stored response, different body returns 422']),
  q('rate-limit', 'Rate-limit order creation per user with Redis', 'Backend', 'medium', 'Scenario', ['Startup', 'Product'], ['Redis', 'rate limiting'],
    ['Fixed window with INCR + EXPIRE', 'Sliding window with a sorted set', 'Atomicity: Lua script or MULTI']),
  q('rest-status', '401 vs 403, and 400 vs 422', 'Backend', 'easy', 'Conceptual', ['Service', 'Startup'], ['HTTP'],
    ['401: not authenticated, 403: authenticated but not allowed', '400: malformed, 422: well-formed but fails validation']),
  q('url-shortener', 'Design a URL shortener for 1,200 writes/sec', 'System design', 'medium', 'Scenario', ['Product'], ['fresher SD'],
    ['Key generation: base62 counter vs hash', 'Read-heavy: cache hot keys', 'Storage estimate for 5 years']),
  q('notification-svc', 'Design the order-ready notification for a canteen app', 'System design', 'easy', 'Scenario', ['Startup'], ['queues'],
    ['Push vs SMS fallback', 'Queue between order service and sender', 'At-least-once delivery means duplicates: dedupe on order id']),
  q('why-us-service', 'Why a service company, when your resume says backend product?', 'HR', 'easy', 'Behavioural', ['Service'], ['motivation'],
    ['Be honest about what you want from the first two years', 'Name the training programme or domain', 'Do not criticise product companies']),
  q('relocation-bond', 'Are you okay with relocation and a 2-year service agreement?', 'HR', 'easy', 'Behavioural', ['Service'], ['logistics'],
    ['Answer directly', 'Ask a clarifying question if needed']),
  q('conflict-teammate', 'Tell me about a disagreement with a teammate on a technical choice', 'Behavioural', 'medium', 'Behavioural', ['Product', 'Startup'], ['STAR'],
    ['Situation in one sentence', 'What each of you proposed and why', 'How it was decided; what you would do differently']),
  q('failure', 'Describe something you built that did not work the first time', 'Behavioural', 'easy', 'Behavioural', ['Product', 'Service', 'Startup'], ['STAR'],
    ['Pick a real technical failure', 'How you found the cause', 'What you changed after']),
]

/** Sample cases the browser can run for JavaScript: ops/args in LeetCode design-problem form. */
export interface SampleCase { name: string; ops: string[]; args: number[][]; expected: (number | null)[] }

export interface CodeProblem {
  kind: 'code' | 'sql'
  statement: string[]
  examples: { input: string; output: string; explain?: string }[]
  constraints: string[]
  hints: string[]
  starter: Record<string, string>
  samples?: SampleCase[]
  className?: string
  query?: string
  before?: string
}

export const codeProblems: Record<string, CodeProblem> = {
  'lru-cache': {
    kind: 'code',
    className: 'LRUCache',
    statement: [
      'Design a data structure that behaves like a Least Recently Used (LRU) cache with a fixed capacity.',
      'Implement the class LRUCache: LRUCache(int capacity) initialises the cache. int get(int key) returns the value for key if present, otherwise -1. void put(int key, int value) inserts or updates the value. If the insert makes the size exceed capacity, evict the least recently used key first.',
      'Both get and put must run in O(1) average time. A get counts as a use.',
    ],
    examples: [{
      input: 'ops  = ["LRUCache","put","put","get","put","get","put","get","get","get"]\nargs = [[2],[1,1],[2,2],[1],[3,3],[2],[4,4],[1],[3],[4]]',
      output: '[null,null,null,1,null,-1,null,-1,3,4]',
      explain: 'put(3,3) evicts key 2 because key 1 was used more recently by get(1). put(4,4) then evicts key 1.',
    }],
    constraints: ['1 ≤ capacity ≤ 3000', '0 ≤ key ≤ 10⁴', '0 ≤ value ≤ 10⁵', 'At most 2 × 10⁵ calls to get and put'],
    hints: [
      'A hash map gives O(1) lookup, but it does not remember order. What structure lets you move an item to the front and remove from the back in O(1)?',
      'A doubly linked list can unlink a node in O(1) if you already hold a pointer to it. Store the node, not the value, in the map.',
      'Use two sentinel nodes (head and tail) so you never special-case an empty list. On get: unlink and insert after head. On put over capacity: remove tail.prev and delete its key from the map.',
    ],
    starter: {
      javascript: 'class LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n  }\n\n  get(key) {\n    return -1;\n  }\n\n  put(key, value) {\n\n  }\n}',
      java: 'class LRUCache {\n    private final int capacity;\n\n    public LRUCache(int capacity) {\n        this.capacity = capacity;\n    }\n\n    public int get(int key) {\n        return -1;\n    }\n\n    public void put(int key, int value) {\n\n    }\n}',
      python: 'class LRUCache:\n\n    def __init__(self, capacity: int):\n        self.capacity = capacity\n\n    def get(self, key: int) -> int:\n        return -1\n\n    def put(self, key: int, value: int) -> None:\n        pass',
      cpp: 'class LRUCache {\npublic:\n    LRUCache(int capacity) {\n\n    }\n\n    int get(int key) {\n        return -1;\n    }\n\n    void put(int key, int value) {\n\n    }\n};',
    },
    samples: [
      { name: 'Example 1', ops: ['LRUCache', 'put', 'put', 'get', 'put', 'get', 'put', 'get', 'get', 'get'], args: [[2], [1, 1], [2, 2], [1], [3, 3], [2], [4, 4], [1], [3], [4]], expected: [null, null, null, 1, null, -1, null, -1, 3, 4] },
      { name: 'Update existing key', ops: ['LRUCache', 'put', 'put', 'get'], args: [[2], [1, 1], [1, 5], [1]], expected: [null, null, null, 5] },
      { name: 'Capacity 1', ops: ['LRUCache', 'put', 'get', 'put', 'get', 'get'], args: [[1], [2, 1], [2], [3, 2], [2], [3]], expected: [null, null, 1, null, -1, 2] },
      { name: 'get refreshes recency', ops: ['LRUCache', 'put', 'put', 'get', 'put', 'get', 'get'], args: [[2], [1, 1], [2, 2], [1], [3, 3], [2], [1]], expected: [null, null, null, 1, null, -1, 1] },
    ],
  },
  'idx-orders': {
    kind: 'sql',
    statement: [
      'A kitchen dashboard polls this query every few seconds. The table is orders(id, canteen_id, status, created_at, total) with about 200,000 rows across 12 canteens.',
      'Write one CREATE INDEX statement so PostgreSQL can answer the query with an Index Only Scan, and explain why your column order works.',
    ],
    query: "SELECT id, status\nFROM orders\nWHERE canteen_id = 3\n  AND created_at > now() - interval '1 day';",
    before: "Seq Scan on orders  (cost=0.00..4718.00 rows=1650 width=12)\n  Filter: ((canteen_id = 3) AND (created_at > (now() - '1 day'::interval)))\n  Rows Removed by Filter: 198298",
    examples: [],
    constraints: ['PostgreSQL 16', 'One index only', 'Index Only Scans also need a recently vacuumed visibility map'],
    hints: [
      'Put the equality column before the range column so matching rows are contiguous in the index.',
      'An Index Only Scan needs every selected column in the index. INCLUDE lets you add payload columns without making them part of the key.',
    ],
    starter: { sql: 'CREATE INDEX ON orders (canteen_id, created_at);' },
  },
}
