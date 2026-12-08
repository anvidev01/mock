import { defineConfig } from '@playwright/test'

/**
 * E2E against the real API (server/, real LLM provider from server/.env) and the Vite dev server.
 * PW_API_PORT / PW_WEB_PORT run an isolated stack (own PGlite dir) instead of reusing dev servers on 8787/5173.
 * TEST_GRANTS=1 enables POST /api/v1/dev/plan, used by e2e/defense.spec.ts to put the test user on Pro.
 */
const API_PORT = process.env.PW_API_PORT ?? '8787'
const WEB_PORT = process.env.PW_WEB_PORT ?? '5173'
const isolated = API_PORT !== '8787'

export default defineConfig({
  testDir: 'e2e',
  timeout: 240_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: isolated ? 'npm --prefix server start' : 'npm --prefix server run dev', url: `http://localhost:${API_PORT}/health`, reuseExistingServer: !isolated, timeout: 120_000,
      env: { TEST_GRANTS: '1', PORT: API_PORT, ...(isolated ? { PGLITE_DIR: './.data/pg-e2e', STORAGE_DIR: './.data/uploads-e2e', WEB_ORIGIN: `http://localhost:${WEB_PORT}` } : {}) },
    },
    { command: `npm run dev -- --port ${WEB_PORT} --strictPort${isolated ? " --bypass-lock" : ""}`, url: `http://localhost:${WEB_PORT}`, reuseExistingServer: !isolated, timeout: 60_000, env: { API_TARGET: `http://localhost:${API_PORT}` } },
  ],
})
