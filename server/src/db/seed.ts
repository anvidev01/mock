import type { Db } from './client.js'
import { questions } from './schema.js'

type Q = [type: string, subject: string, competency: string, topic: string, difficulty: 'easy' | 'medium' | 'hard', text: string]

/** Curated, approved starter question bank (CS fundamentals, DSA, system design, HR, behavioural). */
const bank: Q[] = [
  ['Subject', 'DBMS', 'Database design', 'Normalization', 'medium', 'Explain 1NF, 2NF and 3NF with an example table that violates 2NF, and show how you would fix it.'],
  ['Subject', 'DBMS', 'Transactions', 'ACID properties', 'easy', 'What do the ACID properties guarantee? Give a concrete failure each one prevents.'],
  ['Subject', 'DBMS', 'Transactions', 'Isolation levels', 'hard', 'Compare read committed, repeatable read and serializable isolation. Which anomalies does each allow?'],
  ['Subject', 'DBMS', 'Indexing', 'B-tree indexes', 'medium', 'How does a B-tree index speed up a query, and when would adding an index make things slower?'],
  ['Subject', 'DBMS', 'SQL', 'Joins', 'easy', 'Explain the difference between INNER JOIN, LEFT JOIN and a FULL OUTER JOIN using two small tables.'],
  ['Subject', 'Operating Systems', 'Processes', 'Process vs thread', 'easy', 'What is the difference between a process and a thread? What do threads of the same process share?'],
  ['Subject', 'Operating Systems', 'Concurrency', 'Deadlock', 'medium', 'State the four necessary conditions for deadlock and describe one way to prevent each.'],
  ['Subject', 'Operating Systems', 'Memory', 'Virtual memory and paging', 'medium', 'How does paging implement virtual memory? What happens on a page fault?'],
  ['Subject', 'Operating Systems', 'Scheduling', 'CPU scheduling', 'medium', 'Compare round robin and shortest job first scheduling. What problem can SJF cause?'],
  ['Subject', 'Operating Systems', 'Concurrency', 'Mutex vs semaphore', 'medium', 'What is the difference between a mutex and a counting semaphore? Give a use case for each.'],
  ['Subject', 'Computer Networks', 'Transport layer', 'TCP vs UDP', 'easy', 'Compare TCP and UDP. Why would a video call prefer UDP?'],
  ['Subject', 'Computer Networks', 'Transport layer', 'TCP handshake', 'medium', 'Walk through the TCP three-way handshake and explain why two steps are not enough.'],
  ['Subject', 'Computer Networks', 'Application layer', 'What happens when you type a URL', 'medium', 'What happens, step by step, between typing a URL in the browser and seeing the page?'],
  ['Subject', 'Computer Networks', 'Application layer', 'HTTP and HTTPS', 'medium', 'How does HTTPS protect data in transit? Describe what the TLS handshake establishes.'],
  ['Subject', 'OOP', 'Design', 'Four pillars of OOP', 'easy', 'Explain encapsulation, abstraction, inheritance and polymorphism with one example from a project you built.'],
  ['Subject', 'OOP', 'Design', 'Composition vs inheritance', 'medium', 'When would you prefer composition over inheritance? Give an example where inheritance went wrong.'],
  ['Subject', 'OOP', 'Design', 'SOLID principles', 'hard', 'Pick two SOLID principles and show how violating them makes code harder to change.'],
  ['DSA', 'Data Structures', 'Hashing', 'Hash maps', 'medium', 'How does a hash map handle collisions? What is the time complexity of lookup in the worst case and why?'],
  ['DSA', 'Algorithms', 'Arrays', 'Two pointers', 'easy', 'Given a sorted array and a target, find two numbers that add up to the target. Explain your approach and its complexity.'],
  ['DSA', 'Algorithms', 'Sliding window', 'Longest substring without repeats', 'medium', 'Find the length of the longest substring without repeating characters. Walk through your algorithm on "abcabcbb".'],
  ['DSA', 'Data Structures', 'Linked lists', 'Cycle detection', 'medium', 'How would you detect a cycle in a linked list in O(1) extra space? Why does the method work?'],
  ['DSA', 'Algorithms', 'Graphs', 'BFS vs DFS', 'medium', 'When would you choose BFS over DFS? Explain how to find the shortest path in an unweighted graph.'],
  ['DSA', 'Algorithms', 'Dynamic programming', 'Coin change', 'hard', 'Given coin denominations and an amount, find the minimum number of coins. Define the DP state and transition.'],
  ['DSA', 'Data Structures', 'Heaps', 'Top K elements', 'medium', 'How would you find the k most frequent elements in an array? Compare a heap-based and a bucket-based approach.'],
  ['DSA', 'Algorithms', 'Binary search', 'Binary search on answer', 'hard', 'Explain how binary search can be applied to the answer space, using "minimum capacity to ship packages in D days".'],
  ['System design', 'System Design', 'Scalability', 'URL shortener', 'medium', 'Design a URL shortener. How do you generate short codes, store mappings and handle heavy read traffic?'],
  ['System design', 'System Design', 'Caching', 'Cache strategies', 'medium', 'Explain cache-aside versus write-through caching. How do you keep a Redis cache consistent with the database?'],
  ['System design', 'System Design', 'Scalability', 'Rate limiter', 'hard', 'Design a rate limiter for an API. Compare token bucket and sliding window approaches.'],
  ['System design', 'System Design', 'Data', 'SQL vs NoSQL', 'medium', 'How do you decide between a relational database and a document store for a new service?'],
  ['Technical', 'Backend', 'APIs', 'REST API design', 'medium', 'How would you design REST endpoints for a todo app with sharing? Cover status codes, pagination and authentication.'],
  ['Technical', 'Backend', 'Security', 'Password storage', 'medium', 'How should a backend store user passwords, and why is a fast hash like SHA-256 alone not enough?'],
  ['Technical', 'Frontend', 'JavaScript', 'Event loop', 'medium', 'Explain the JavaScript event loop. In what order do a setTimeout callback and a resolved promise callback run?'],
  ['Technical', 'Backend', 'Concurrency', 'Race conditions', 'hard', 'Two requests try to book the last seat at the same time. How do you prevent double booking?'],
  ['Resume Defense', 'Projects', 'Ownership', 'Project deep dive', 'medium', 'Pick the project on your resume you are proudest of. What exactly did you build yourself, and what would you change now?'],
  ['Resume Defense', 'Projects', 'Ownership', 'Technical decisions', 'medium', 'Why did you choose this tech stack for your project? What alternative did you consider and reject?'],
  ['HR', 'HR', 'Motivation', 'Tell me about yourself', 'easy', 'Tell me about yourself in under two minutes, focusing on what led you to apply for this role.'],
  ['HR', 'HR', 'Motivation', 'Why this company', 'easy', 'Why do you want to join this company, and what do you know about what we build?'],
  ['HR', 'HR', 'Self-awareness', 'Strengths and weaknesses', 'easy', 'What is one real weakness you are working on, and what have you done about it in the last six months?'],
  ['HR', 'HR', 'Career goals', 'Five-year plan', 'easy', 'Where do you see yourself in five years, and how does this role fit into that?'],
  ['Behavioural', 'Behavioural', 'Teamwork', 'Conflict in a team', 'medium', 'Describe a time you disagreed with a teammate on a technical decision. What did you do and what was the outcome?'],
  ['Behavioural', 'Behavioural', 'Resilience', 'Failure', 'medium', 'Tell me about a time a project or exam went badly. What did you learn and change afterwards?'],
  ['Behavioural', 'Behavioural', 'Ownership', 'Deadline pressure', 'medium', 'Describe a time you had to deliver under a tight deadline. How did you prioritise and what did you cut?'],
  ['Behavioural', 'Behavioural', 'Leadership', 'Leading without authority', 'hard', 'Tell me about a time you got a group to act on your idea without being its formal leader.'],
]

export async function seedQuestions(db: Db) {
  const rows = bank.map(([type, subject, competency, topic, difficulty, text]) => ({ type, subject, competency, topic, difficulty, text, status: 'approved', source: 'curated' }))
  await db.insert(questions).values(rows).onConflictDoNothing({ target: questions.text })
  return rows.length
}
