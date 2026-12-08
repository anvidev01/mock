/**
 * Curated skills dictionary used by the deterministic resume and JD parsers (D8).
 * `family` groups related skills: a JD skill counts as a partial match when the
 * resume has a different skill from the same family.
 */
export interface SkillDef {
  name: string
  aliases?: string[]
  category: 'language' | 'frontend' | 'backend' | 'database' | 'cloud' | 'devops' | 'data' | 'ml' | 'mobile' | 'cs' | 'tool' | 'soft'
  family?: string
  /** Match aliases case-sensitively (for short names like "C", "Go", "R"). */
  caseSensitive?: boolean
}

export const skills: SkillDef[] = [
  // Languages
  { name: 'Python', category: 'language', family: 'scripting' },
  { name: 'Java', category: 'language', family: 'jvm' },
  { name: 'Kotlin', category: 'language', family: 'jvm' },
  { name: 'Scala', category: 'language', family: 'jvm' },
  { name: 'JavaScript', aliases: ['JS', 'ES6'], category: 'language', family: 'js', caseSensitive: true },
  { name: 'TypeScript', aliases: ['TS'], category: 'language', family: 'js', caseSensitive: true },
  { name: 'C', category: 'language', family: 'systems', caseSensitive: true },
  { name: 'C++', aliases: ['CPP', 'cpp'], category: 'language', family: 'systems' },
  { name: 'C#', aliases: ['.NET', 'dotnet'], category: 'language', family: 'dotnet' },
  { name: 'Go', aliases: ['Golang'], category: 'language', family: 'systems', caseSensitive: true },
  { name: 'Rust', category: 'language', family: 'systems' },
  { name: 'Ruby', category: 'language', family: 'scripting' },
  { name: 'PHP', category: 'language', family: 'scripting' },
  { name: 'Swift', category: 'language', family: 'mobile-native' },
  { name: 'R', category: 'language', family: 'stats', caseSensitive: true },
  { name: 'SQL', category: 'database', family: 'sql', caseSensitive: true },
  { name: 'Bash', aliases: ['Shell scripting', 'shell'], category: 'tool', family: 'scripting' },
  // Frontend
  { name: 'React', aliases: ['React.js', 'ReactJS'], category: 'frontend', family: 'spa' },
  { name: 'Next.js', aliases: ['NextJS'], category: 'frontend', family: 'spa' },
  { name: 'Angular', category: 'frontend', family: 'spa' },
  { name: 'Vue', aliases: ['Vue.js', 'VueJS'], category: 'frontend', family: 'spa' },
  { name: 'Svelte', category: 'frontend', family: 'spa' },
  { name: 'Redux', category: 'frontend', family: 'state' },
  { name: 'HTML', aliases: ['HTML5'], category: 'frontend', family: 'web' },
  { name: 'CSS', aliases: ['CSS3'], category: 'frontend', family: 'web' },
  { name: 'Tailwind CSS', aliases: ['Tailwind', 'TailwindCSS'], category: 'frontend', family: 'css' },
  { name: 'Sass', aliases: ['SCSS'], category: 'frontend', family: 'css' },
  { name: 'Webpack', category: 'frontend', family: 'bundler' },
  { name: 'Vite', category: 'frontend', family: 'bundler' },
  // Backend
  { name: 'Node.js', aliases: ['NodeJS', 'Node'], category: 'backend', family: 'js-server', caseSensitive: true },
  { name: 'Express', aliases: ['Express.js', 'ExpressJS'], category: 'backend', family: 'js-server' },
  { name: 'Fastify', category: 'backend', family: 'js-server' },
  { name: 'NestJS', category: 'backend', family: 'js-server' },
  { name: 'Django', category: 'backend', family: 'py-web' },
  { name: 'Flask', category: 'backend', family: 'py-web' },
  { name: 'FastAPI', category: 'backend', family: 'py-web' },
  { name: 'Spring Boot', aliases: ['Spring', 'SpringBoot'], category: 'backend', family: 'jvm-web' },
  { name: 'Hibernate', category: 'backend', family: 'orm' },
  { name: 'REST APIs', aliases: ['REST', 'RESTful', 'REST API'], category: 'backend', family: 'api' },
  { name: 'GraphQL', category: 'backend', family: 'api' },
  { name: 'gRPC', category: 'backend', family: 'api' },
  { name: 'Microservices', aliases: ['microservice'], category: 'backend', family: 'architecture' },
  { name: 'WebSockets', aliases: ['WebSocket', 'Socket.io'], category: 'backend', family: 'realtime' },
  { name: 'OAuth', aliases: ['JWT', 'OAuth2'], category: 'backend', family: 'auth' },
  // Databases
  { name: 'PostgreSQL', aliases: ['Postgres'], category: 'database', family: 'sql' },
  { name: 'MySQL', category: 'database', family: 'sql' },
  { name: 'SQLite', category: 'database', family: 'sql' },
  { name: 'Oracle', category: 'database', family: 'sql' },
  { name: 'MongoDB', aliases: ['Mongo'], category: 'database', family: 'nosql' },
  { name: 'Redis', category: 'database', family: 'cache' },
  { name: 'Cassandra', category: 'database', family: 'nosql' },
  { name: 'DynamoDB', category: 'database', family: 'nosql' },
  { name: 'Firebase', category: 'database', family: 'baas' },
  { name: 'Elasticsearch', category: 'database', family: 'search' },
  // Cloud / DevOps
  { name: 'AWS', aliases: ['Amazon Web Services', 'EC2', 'S3', 'Lambda'], category: 'cloud', family: 'cloud' },
  { name: 'GCP', aliases: ['Google Cloud'], category: 'cloud', family: 'cloud' },
  { name: 'Azure', category: 'cloud', family: 'cloud' },
  { name: 'Docker', category: 'devops', family: 'containers' },
  { name: 'Kubernetes', aliases: ['K8s'], category: 'devops', family: 'containers' },
  { name: 'Terraform', category: 'devops', family: 'iac' },
  { name: 'CI/CD', aliases: ['GitHub Actions', 'Jenkins', 'GitLab CI', 'continuous integration'], category: 'devops', family: 'ci' },
  { name: 'Linux', aliases: ['Unix'], category: 'devops', family: 'os' },
  { name: 'Nginx', category: 'devops', family: 'web-server' },
  { name: 'Kafka', aliases: ['Apache Kafka'], category: 'backend', family: 'messaging' },
  { name: 'RabbitMQ', category: 'backend', family: 'messaging' },
  { name: 'Prometheus', aliases: ['Grafana'], category: 'devops', family: 'observability' },
  // Data / ML
  { name: 'Pandas', category: 'data', family: 'py-data' },
  { name: 'NumPy', category: 'data', family: 'py-data' },
  { name: 'Matplotlib', aliases: ['Seaborn'], category: 'data', family: 'viz' },
  { name: 'Power BI', aliases: ['PowerBI'], category: 'data', family: 'bi' },
  { name: 'Tableau', category: 'data', family: 'bi' },
  { name: 'Excel', aliases: ['MS Excel', 'Microsoft Excel'], category: 'data', family: 'bi' },
  { name: 'Apache Spark', aliases: ['Spark', 'PySpark'], category: 'data', family: 'big-data' },
  { name: 'Hadoop', category: 'data', family: 'big-data' },
  { name: 'Airflow', category: 'data', family: 'orchestration' },
  { name: 'ETL', category: 'data', family: 'pipelines', caseSensitive: true },
  { name: 'Statistics', aliases: ['statistical analysis', 'hypothesis testing'], category: 'data', family: 'stats' },
  { name: 'Machine Learning', aliases: ['ML'], category: 'ml', family: 'ml', caseSensitive: false },
  { name: 'Deep Learning', category: 'ml', family: 'ml' },
  { name: 'TensorFlow', aliases: ['Keras'], category: 'ml', family: 'dl-framework' },
  { name: 'PyTorch', category: 'ml', family: 'dl-framework' },
  { name: 'scikit-learn', aliases: ['sklearn', 'scikit learn'], category: 'ml', family: 'ml-lib' },
  { name: 'NLP', aliases: ['Natural Language Processing'], category: 'ml', family: 'ml-domain' },
  { name: 'Computer Vision', aliases: ['OpenCV'], category: 'ml', family: 'ml-domain' },
  { name: 'LLMs', aliases: ['LLM', 'large language models', 'RAG'], category: 'ml', family: 'ml-domain' },
  // Mobile
  { name: 'Android', category: 'mobile', family: 'mobile-native' },
  { name: 'iOS', category: 'mobile', family: 'mobile-native', caseSensitive: true },
  { name: 'React Native', category: 'mobile', family: 'mobile-cross' },
  { name: 'Flutter', aliases: ['Dart'], category: 'mobile', family: 'mobile-cross' },
  { name: 'Jetpack Compose', category: 'mobile', family: 'android-ui' },
  // CS fundamentals
  { name: 'Data Structures', aliases: ['DSA', 'data structures and algorithms'], category: 'cs', family: 'dsa' },
  { name: 'Algorithms', category: 'cs', family: 'dsa' },
  { name: 'Operating Systems', aliases: ['OS concepts'], category: 'cs', family: 'cs-core' },
  { name: 'DBMS', aliases: ['database management systems', 'database design', 'normalization'], category: 'cs', family: 'cs-core' },
  { name: 'Computer Networks', aliases: ['networking', 'TCP/IP', 'HTTP'], category: 'cs', family: 'cs-core' },
  { name: 'OOP', aliases: ['object-oriented programming', 'object oriented programming', 'OOPS'], category: 'cs', family: 'design' },
  { name: 'System Design', aliases: ['distributed systems', 'scalability'], category: 'cs', family: 'architecture' },
  { name: 'Design Patterns', category: 'cs', family: 'design' },
  { name: 'Multithreading', aliases: ['concurrency'], category: 'cs', family: 'cs-core' },
  // Tools
  { name: 'Git', aliases: ['GitHub', 'GitLab'], category: 'tool', family: 'vcs' },
  { name: 'Jira', category: 'tool', family: 'pm' },
  { name: 'Postman', category: 'tool', family: 'api-tools' },
  { name: 'Figma', category: 'tool', family: 'design-tools' },
  { name: 'Unit Testing', aliases: ['Jest', 'JUnit', 'PyTest', 'Vitest', 'Mocha', 'testing'], category: 'tool', family: 'testing' },
  { name: 'Selenium', aliases: ['Cypress', 'Playwright'], category: 'tool', family: 'e2e-testing' },
  { name: 'Agile', aliases: ['Scrum'], category: 'soft', family: 'process' },
  // Soft skills (only matched literally)
  { name: 'Communication', category: 'soft', family: 'soft' },
  { name: 'Leadership', category: 'soft', family: 'soft' },
  { name: 'Teamwork', aliases: ['team player', 'collaboration'], category: 'soft', family: 'soft' },
  { name: 'Problem Solving', aliases: ['problem-solving'], category: 'soft', family: 'soft' },
]

/** Skill lists per target role, used for keyword coverage. */
export const roleSkills: Record<string, string[]> = {
  'Software Engineer': ['Data Structures', 'Algorithms', 'OOP', 'Git', 'SQL', 'REST APIs', 'Operating Systems', 'DBMS', 'Computer Networks', 'Unit Testing', 'Java', 'Python'],
  'Backend Engineer': ['Java', 'Python', 'Node.js', 'REST APIs', 'SQL', 'PostgreSQL', 'Redis', 'Docker', 'Microservices', 'System Design', 'Git', 'Unit Testing', 'DBMS'],
  'Frontend Engineer': ['JavaScript', 'TypeScript', 'React', 'HTML', 'CSS', 'Redux', 'REST APIs', 'Git', 'Unit Testing', 'Webpack', 'Tailwind CSS'],
  'Full Stack Engineer': ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'SQL', 'MongoDB', 'REST APIs', 'Git', 'Docker', 'HTML', 'CSS'],
  'Data Analyst': ['SQL', 'Excel', 'Python', 'Pandas', 'Power BI', 'Tableau', 'Statistics', 'Matplotlib', 'ETL'],
  'Data Scientist': ['Python', 'Pandas', 'NumPy', 'scikit-learn', 'Machine Learning', 'Statistics', 'SQL', 'Deep Learning', 'Matplotlib'],
  'ML Engineer': ['Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'scikit-learn', 'Docker', 'SQL', 'NLP', 'AWS'],
  'DevOps Engineer': ['Linux', 'Docker', 'Kubernetes', 'AWS', 'Terraform', 'CI/CD', 'Bash', 'Git', 'Prometheus', 'Nginx'],
  'Android Developer': ['Kotlin', 'Java', 'Android', 'Jetpack Compose', 'REST APIs', 'Git', 'SQLite', 'Firebase', 'Unit Testing'],
}

/** Map free-text target roles ("Backend Engineer (SDE-1)", "backend intern") to a roleSkills key. */
export function resolveRole(role: string | null | undefined): string {
  const r = (role ?? '').toLowerCase()
  if (/back.?end/.test(r)) return 'Backend Engineer'
  if (/front.?end|ui engineer|react/.test(r)) return 'Frontend Engineer'
  if (/full.?stack|mern/.test(r)) return 'Full Stack Engineer'
  if (/data analyst|business analyst|analytics/.test(r)) return 'Data Analyst'
  if (/data scien/.test(r)) return 'Data Scientist'
  if (/\bml\b|machine learning|ai engineer/.test(r)) return 'ML Engineer'
  if (/devops|sre|site reliability|platform|cloud/.test(r)) return 'DevOps Engineer'
  if (/android|mobile/.test(r)) return 'Android Developer'
  return 'Software Engineer'
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const compiled = skills.map((s) => {
  const terms = [s.name, ...(s.aliases ?? [])]
  const pattern = terms.map((t) => escape(t)).join('|')
  // Custom boundaries: skills like C++, C#, .NET, Node.js end with non-word characters.
  const re = new RegExp(`(?<![A-Za-z0-9_+#.])(?:${pattern})(?![A-Za-z0-9_+#]|\\.[A-Za-z])`, s.caseSensitive ? 'g' : 'gi')
  return { def: s, re }
})

export const skillByName = new Map(skills.map((s) => [s.name, s]))

/** Return canonical skill names found in text, in dictionary order. */
export function findSkills(text: string): string[] {
  const found: string[] = []
  for (const { def, re } of compiled) {
    re.lastIndex = 0
    if (re.test(text)) found.push(def.name)
  }
  return found
}

export function textMentionsSkill(text: string, name: string): boolean {
  const c = compiled.find((x) => x.def.name === name)
  if (!c) return false
  c.re.lastIndex = 0
  return c.re.test(text)
}
