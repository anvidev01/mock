// Runs the API (server/) and the Vite dev server together. Ctrl+C stops both.
import { spawn } from 'node:child_process'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const procs = [
  ['api', spawn(npm, ['--prefix', 'server', 'run', 'dev'], { stdio: 'inherit' })],
  ['web', spawn(npm, ['run', 'dev'], { stdio: 'inherit' })],
]
const stop = () => { for (const [, p] of procs) p.kill('SIGTERM') }
for (const [name, p] of procs) p.on('exit', (code) => { console.log(`[${name}] exited (${code})`); stop(); process.exit(code ?? 0) })
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
