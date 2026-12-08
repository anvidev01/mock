import { test, expect } from '@playwright/test'

const ANSWER = 'Normalization splits a table so that every non-key column depends on the whole key and nothing but the key. In my canteen project the orders table repeated item prices, so I moved items into their own table, which removed update anomalies and made price changes a single-row update.'

test('practice, library, bookmarks and notifications on real data', async ({ page }) => {
  const email = `content-${Date.now()}@example.com`
  await page.goto('/signup')
  await page.getByLabel('Full name').fill('Kabir Nair')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('Interview2026!')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/onboarding/)

  // A brand-new user: 0 notifications, 0 bookmarks, 0 attempted.
  await page.goto('/app/notifications')
  await expect(page.getByText('No notifications yet')).toBeVisible()
  await expect(page.getByTestId('notif-dot')).toHaveCount(0)
  await page.goto('/app/bookmarks')
  await expect(page.getByText('No bookmarks yet')).toBeVisible()
  await page.goto('/app/practice')
  await expect(page.getByTestId('bank-summary')).toHaveText(/^0 of \d+ attempted · 0 weak$/)

  // Browse the bank, filter, bookmark.
  await page.getByLabel('Subject').selectOption('DBMS')
  await page.getByLabel('Question type').selectOption('Conceptual')
  const row = page.getByTestId('bank-row').filter({ hasText: 'Explain isolation levels and the anomaly each one prevents' })
  await expect(row).toBeVisible()
  await expect(page.getByTestId('bank-row').filter({ hasText: 'TCP' })).toHaveCount(0)
  await row.getByRole('button', { name: 'Bookmark' }).click()
  await expect(row.getByRole('button', { name: 'Remove bookmark' })).toBeVisible()
  await page.goto('/app/bookmarks')
  await expect(page.getByTestId('bookmark-item').filter({ hasText: 'Explain isolation levels' })).toBeVisible()

  // Library: open an article, mark it helpful.
  await page.goto('/app/library')
  await page.getByRole('link', { name: /Deadlocks: the four Coffman conditions/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: /Deadlocks/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The four conditions' })).toBeVisible()
  await page.getByRole('button', { name: 'Yes' }).click()
  await expect(page.getByText('Thanks, your answer is saved.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Yes' })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Yes' })).toHaveAttribute('aria-pressed', 'true')

  // Interview report (fast path through the API, real LLM) → notification appears.
  const created = await page.request.post('/api/v1/interviews', { data: { type: 'Subject', durationMinutes: 10, mode: 'text', focusAreas: ['DBMS normalization'] } })
  expect(created.status()).toBe(201)
  const id = (await created.json()).interview.id
  const started = await page.request.post(`/api/v1/interviews/${id}/start`, { data: {} })
  expect(started.ok(), await started.text()).toBe(true)
  for (let i = 0; i < 2; i++) {
    const r = await page.request.post(`/api/v1/interviews/${id}/answer`, { data: { answer: ANSWER } })
    expect(r.ok(), await r.text()).toBe(true)
    if ((await r.json()).done) break
  }
  const fin = await page.request.post(`/api/v1/interviews/${id}/finish`, { data: {} })
  expect(fin.ok(), await fin.text()).toBe(true)
  await page.goto('/app/notifications')
  await expect(page.getByTestId('notif-dot')).toBeVisible()
  const n = page.getByTestId('notification').filter({ hasText: 'Your interview report is ready' })
  await expect(n).toBeVisible()
  await page.getByRole('button', { name: 'Mark all as read' }).click()
  await expect(page.getByTestId('notif-dot')).toHaveCount(0)
})
