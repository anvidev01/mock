// Screenshot routes of the running dev/preview server.
// Usage: node scripts/shoot.mjs [--base http://localhost:5173] [--mobile] [--out review/screens] /route1 /route2 ...
// Full-page PNGs are written to <out>/<route-slug>[-m].png
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const args = process.argv.slice(2)
let base = 'http://localhost:5173', out = 'review/screens', mobile = false
const routes = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--base') base = args[++i]
  else if (args[i] === '--out') out = args[++i]
  else if (args[i] === '--mobile') mobile = true
  else routes.push(args[i])
}
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const ctx = await browser.newContext(mobile
  ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
  : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', e => errors.push(`${page.url()}: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') errors.push(`${page.url()}: ${m.text()}`) })
for (const r of routes) {
  await page.goto(base + r, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  const slug = (r.replace(/^\//, '').replace(/[\/?=&#]+/g, '_') || 'root') + (mobile ? '-m' : '')
  await page.screenshot({ path: `${out}/${slug}.png`, fullPage: true })
  console.log(`${out}/${slug}.png`)
}
if (errors.length) console.log('ERRORS:\n' + errors.join('\n'))
await browser.close()
