import { test, expect } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const RESUME = path.join(dir, 'fixtures', 'resume.txt')

const ANSWER = 'I profiled the order endpoint myself and found a sequential scan on the orders table, so I added a composite index on canteen_id and created_at. I also cached the menu query in memory for sixty seconds because menus rarely change. Average latency dropped by about 40 percent. The trade-off was stale menus, so I clear the cache whenever a canteen edits its menu.'

test('Resume Defense: upload resume → claims → defend one claim in text mode → status changes', async ({ page }) => {
  const email = `e2e-defense-${Date.now()}@example.com`
  await page.goto('/signup')
  await page.getByLabel('Full name').fill('Riya Sharma')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('Interview2026!')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/onboarding/)
  await page.getByLabel('Target role').fill('Backend Engineer')
  await page.getByLabel('Graduation year').fill('2026')
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await page.locator('input[type=file]').setInputFiles(RESUME)
  await expect(page.getByTestId('onboarding-resume')).toContainText('resume.txt uploaded')

  // Free plan: locked, with an honest message.
  await page.goto('/app/defense')
  await expect(page.getByText("Upgrades aren't available yet")).toBeVisible()

  // Test-only grant (TEST_GRANTS=1 on the API), then claims appear.
  const grant = await page.request.post('/api/v1/dev/plan', { data: { tier: 'Pro' } })
  expect(grant.ok(), 'start the API with TEST_GRANTS=1 (see playwright.config.ts)').toBeTruthy()
  await page.reload()
  await expect(page.getByTestId('claim').first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Campus Food Ordering API' })).toBeVisible()
  const claimText = 'Reduced average order latency by 40% by adding indexes and caching menu queries'
  const claim = page.getByTestId('claim').filter({ hasText: claimText })
  await expect(claim).toContainText('Not yet asked')

  // Defend it in Text mode: device check → live room.
  await claim.getByRole('checkbox').check()
  await page.getByRole('radio', { name: 'Text' }).click()
  await page.getByRole('button', { name: 'Defend these claims' }).click()
  await expect(page).toHaveURL(/\/app\/interviews\/check\?id=/)
  await page.getByRole('button', { name: 'Start interview' }).click()
  await expect(page).toHaveURL(/\/app\/interviews\/live\?id=/)
  await expect(page.getByTestId('question')).toBeVisible({ timeout: 90_000 })
  await page.getByLabel('Your answer').fill(ANSWER)
  await page.getByRole('button', { name: 'Submit answer' }).click()
  await expect(page.getByText('1 answered')).toBeVisible({ timeout: 90_000 })
  await page.getByRole('button', { name: 'End' }).click()
  await page.getByRole('button', { name: 'End and get report' }).click()
  await expect(page).toHaveURL(/\/app\/interviews\/[0-9a-f-]{36}\/report/)
  await expect(page.getByTestId('report')).toBeVisible({ timeout: 150_000 })

  // The claim was assessed.
  await page.goto('/app/defense')
  const after = page.getByTestId('claim').filter({ hasText: claimText })
  await expect(after).toBeVisible()
  await expect(after).not.toContainText('Not yet asked')
  await expect(after).toContainText(/Demonstrated|Partly shown|Not shown/i)
  await expect(after).toContainText('Last assessed')
})
