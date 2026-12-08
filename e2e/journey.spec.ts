import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const RESUME = path.join(dir, 'fixtures', 'resume.txt')

const JD = `Backend Engineer (SDE-1)

We are hiring a Backend Engineer to build APIs for our payments platform. 0-2 years of experience.

Requirements:
- Strong JavaScript or TypeScript with Node.js
- Experience designing REST APIs
- Good knowledge of SQL and PostgreSQL
- Familiarity with Git

Nice to have:
- Docker
- Redis
- AWS`

const ANSWERS = [
  'In my campus food ordering project I built a REST API with Node.js and Express backed by PostgreSQL. I added indexes on the orders table and cached the menu queries, which reduced average order latency by about forty percent.',
  'I would design the endpoint to be idempotent using an idempotency key stored in PostgreSQL with a unique constraint, validate input, return clear status codes, and write integration tests with Jest for the main paths.',
]

test('unauthenticated /app redirects to /login', async ({ page }) => {
  await page.goto('/app')
  await expect(page).toHaveURL(/\/login\?next=%2Fapp/)
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible()
})

test('sample report stays public', async ({ page }) => {
  await page.goto('/sample-report')
  await expect(page).toHaveURL(/\/sample-report/)
})

async function answerCurrent(page: Page, text: string) {
  await expect(page.getByTestId('question')).toBeVisible({ timeout: 90_000 })
  await page.getByLabel('Your answer').fill(text)
  await page.getByRole('button', { name: 'Submit answer' }).click()
}

test('signup → onboarding → resume → JD match → text interview → report', async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`

  // Signup
  await page.goto('/signup')
  await page.getByLabel('Full name').fill('Riya Sharma')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('Interview2026!')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/onboarding/)

  // Onboarding: profile
  await page.getByLabel('Target role').fill('Backend Engineer')
  await page.getByLabel('Graduation year').fill('2026')
  await page.getByRole('button', { name: 'Save and continue' }).click()

  // Onboarding: resume upload
  await page.locator('input[type=file]').setInputFiles(RESUME)
  await expect(page.getByTestId('onboarding-resume')).toContainText('resume.txt uploaded')
  await expect(page.getByTestId('onboarding-resume')).toContainText('Node.js')
  await page.getByRole('button', { name: 'Continue' }).click()

  // Onboarding: JD → job detail
  await page.getByLabel('Job description').fill(JD)
  await page.getByRole('button', { name: 'Save JD and see match' }).click()
  await expect(page).toHaveURL(/\/app\/jobs\/[0-9a-f-]{36}/)
  await page.getByRole('button', { name: 'Match my resume' }).click()
  const match = page.getByTestId('jd-match')
  await expect(match).toContainText('%')
  await expect(match).toContainText('Node.js')

  // Real user identity in the shell
  await page.getByRole('button', { name: /Riya/ }).click()
  await expect(page.getByRole('menu')).toContainText(email)
  await page.keyboard.press('Escape')
  await page.mouse.click(5, 300)

  // Resume Studio shows the parsed version
  await page.goto('/app/resume')
  await expect(page.getByTestId('ats')).toContainText('ATS score')

  // Interview setup: text mode, short, linked to the JD
  await page.goto('/app/interviews/new')
  await page.getByRole('radio', { name: 'Text' }).click()
  await page.getByLabel('Length').selectOption('10')
  await page.getByLabel('Job description').selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Start interview' }).click()
  await expect(page).toHaveURL(/\/app\/interviews\/live\?id=/)

  // Two answers
  await answerCurrent(page, ANSWERS[0])
  await expect(page.getByText('1 answered')).toBeVisible({ timeout: 90_000 })
  await answerCurrent(page, ANSWERS[1])
  await expect(page.getByText('2 answered').or(page.getByTestId('report-generating')).or(page.getByTestId('report'))).toBeVisible({ timeout: 90_000 })

  // End (if the interviewer has not already finished) → report
  if (await page.getByRole('button', { name: 'End' }).isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'End' }).click()
    await page.getByRole('button', { name: 'End and get report' }).click()
  }
  await expect(page).toHaveURL(/\/app\/interviews\/[0-9a-f-]{36}\/report/)
  const report = page.getByTestId('report')
  await expect(report).toBeVisible({ timeout: 150_000 })
  await expect(page.getByTestId('overall-score')).toHaveText(/^\d{1,3}$/)
  await expect(report).toContainText('Feedback on your answers')

  // History and dashboard reflect it
  await page.goto('/app/interviews')
  await expect(page.getByRole('table')).toContainText('completed')
})
