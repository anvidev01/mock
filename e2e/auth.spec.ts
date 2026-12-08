import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** The dev ConsoleMailer appends every email to this file when SMTP is not configured (NODE_ENV=development). */
const MAIL_LOG = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'server', '.data', 'dev-mail.log')

async function linkFromMail(to: string, pathPart: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const raw = await readFile(MAIL_LOG, 'utf8').catch(() => '')
    const hit = raw.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as { to: string; text: string })
      .reverse().find((m) => m.to === to && m.text.includes(pathPart))
    const url = hit?.text.match(/https?:\/\/\S+/)?.[0]
    if (url) return url
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`no ${pathPart} mail for ${to} in ${MAIL_LOG} (is SMTP_HOST set? then mail is sent for real)`)
}

async function login(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
}

test('signup → logout → forgot → reset → login with the new password', async ({ page }) => {
  const email = `e2e-auth-${Date.now()}@example.com`
  await page.goto('/signup')
  await page.getByLabel('Full name').fill('Auth Tester')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('first-password-1')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/onboarding/)
  expect(await linkFromMail(email, '/verify-email')).toContain('/verify-email?token=')

  await page.request.post('/api/v1/auth/logout')
  await page.goto('/app')
  await expect(page).toHaveURL(/\/login/)

  await page.goto('/forgot-password')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByText(/If an account exists for/)).toBeVisible()

  const reset = new URL(await linkFromMail(email, '/reset-password'))
  await page.goto(reset.pathname + reset.search)
  await page.getByLabel('New password', { exact: true }).fill('second-password-2')
  await page.getByLabel('Confirm new password').fill('second-password-2')
  await page.getByRole('button', { name: 'Set new password' }).click()
  await expect(page).toHaveURL(/\/login\?reset=1/)
  await expect(page.getByText('Password updated.')).toBeVisible()

  // The reset link is single-use.
  await page.goto(reset.pathname + reset.search)
  await page.getByLabel('New password', { exact: true }).fill('third-password-3')
  await page.getByLabel('Confirm new password').fill('third-password-3')
  await page.getByRole('button', { name: 'Set new password' }).click()
  await expect(page.getByText('This reset link is invalid or has expired')).toBeVisible()

  await login(page, email, 'first-password-1')
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible()
  await login(page, email, 'second-password-2')
  await expect(page).toHaveURL(/\/app/)
})

test('forgot password does not reveal unknown emails', async ({ page }) => {
  await page.goto('/forgot-password')
  await page.getByLabel('Email').fill(`nobody-${Date.now()}@example.com`)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByText(/If an account exists for/)).toBeVisible()
})

test('Google button is shown and starts an OAuth redirect to Google', async ({ page, request }) => {
  const providers = await (await request.get('/api/v1/auth/providers')).json()
  test.skip(!providers.google, 'GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET not set in server/.env')
  await page.goto('/login?next=%2Fapp%2Freports')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()

  const res = await request.get('/api/v1/auth/google/start?next=%2Fapp%2Freports', { maxRedirects: 0 })
  expect(res.status()).toBe(302)
  const loc = new URL(res.headers()['location'])
  expect(loc.origin).toBe('https://accounts.google.com')
  expect(loc.searchParams.get('client_id')).toMatch(/\.apps\.googleusercontent\.com$/)
  expect(loc.searchParams.get('redirect_uri')).toBe('http://localhost:8787/api/v1/auth/google/callback')
  expect(loc.searchParams.get('state')!.length).toBeGreaterThan(20)
  expect(loc.searchParams.get('code_challenge_method')).toBe('S256')

  // A forged callback (state mismatch) lands back on /login with a readable message.
  await page.goto('/api/v1/auth/google/callback?code=x&state=forged')
  await expect(page).toHaveURL(/\/login\?error=oauth_state/)
  await expect(page.getByText('Your Google sign-in session expired or did not match')).toBeVisible()
})
