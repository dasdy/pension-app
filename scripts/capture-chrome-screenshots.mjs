/**
 * Captures screenshots using the locally installed Google Chrome (Playwright `channel: 'chrome'`).
 * Start `npm run dev` first (default http://localhost:5173).
 *
 * BASE_URL=http://localhost:5173 npm run screenshots:chrome
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:5173/'
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(__dirname, '../docs/screenshots')

await fs.mkdir(outDir, { recursive: true })

let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  })
} catch (err) {
  console.error(
    'Could not launch Google Chrome. Install Chrome, or install Playwright browsers: npx playwright install chrome',
  )
  throw err
}

const viewport = { width: 1440, height: 900 }
const page = await browser.newPage({ viewport })

async function shot(name) {
  const file = path.join(outDir, name)
  await page.screenshot({ path: file, fullPage: true })
  console.log(`Wrote ${file}`)
}

await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
await page.getByRole('navigation', { name: 'Main views' }).waitFor({ state: 'visible' })
await page.locator('.view-wrap').first().waitFor({ state: 'visible' })
await page.waitForTimeout(800)
await shot('chrome-dashboard.png')

await page.getByRole('button', { name: 'Visuals' }).click()
await page.locator('.view-wrap').first().waitFor({ state: 'visible' })
await page.waitForTimeout(1200)
await shot('chrome-visuals.png')

await page.getByRole('button', { name: 'Assumptions' }).click()
await page.locator('.view-wrap').first().waitFor({ state: 'visible' })
await page.waitForTimeout(500)
await shot('chrome-assumptions.png')

await browser.close()
console.log('Done.')
