import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 5173)
// Vite binds to `localhost` by default; using the same hostname avoids
// IPv4/IPv6 resolution mismatches when Playwright probes the webServer URL.
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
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
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI && !process.env.COVERAGE,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 60_000,
  },
})
