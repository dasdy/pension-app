import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 5173)
// Pin to IPv4 loopback — Vite listens on localhost (often ::1 + 127.0.0.1) and
// Playwright's webServer probe can stall on IPv6 mismatches during shutdown.
const BASE_URL = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Google Chrome (`channel: 'chrome'`) teardown deadlocks with ≥3 parallel workers
  // on this project (suite finishes but worker processes never exit). Two workers
  // keeps the suite fast enough while guaranteeing clean shutdown.
  workers: 2,
  globalTeardown: './e2e/global-teardown.ts',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    // Hero figures count to new values (TweenNumber). Specs read text right after an input
    // changes, so they run with reduced motion (instant values); e2e/value-motion.spec.ts opts out.
    reducedMotion: 'reduce',
  },
  projects: [
    {
      // Use the locally installed Google Chrome (matches scripts/capture-chrome-screenshots.mjs)
      // so no Playwright browser download is required. Switch to `chromium` if you'd rather
      // run `npx playwright install chromium`.
      name: 'chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort --host 127.0.0.1`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI && !process.env.COVERAGE,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 60_000,
  },
})
