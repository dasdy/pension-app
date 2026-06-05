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

const baseUrl = process.env.BASE_URL ?? 'http://localhost:5173/'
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
const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })

/**
 * The app pins the desktop layout to 100dvh and scrolls inside inner panes
 * (see @media (min-width: 901px) in src/styles/global.css). `fullPage: true`
 * alone would clip everything below the fold, so before each shot we release
 * the overflow/height locks and let the document grow to its natural height.
 */
const releaseScrollLockCSS = `
  html, body, #root, .app-frame, .app-main {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
  }
  .view-wrap.view-grid,
  .view-wrap.view-scroll {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
    flex: none !important;
  }
  .view-grid { height: auto !important; }
  .view-col-scroll {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
  }
`

async function shot(name, { sidebarOpenCount = Infinity } = {}) {
  // Inject on every shot — SPA tab switches don't reset the stylesheet, but
  // re-adding is cheap and keeps this idempotent.
  await page.addStyleTag({ content: releaseScrollLockCSS })
  // Force sidebar <details> sections open/closed. Dashboard keeps only the
  // first two open so the sidebar doesn't dwarf the KPI/chart area; other
  // views expand everything.
  await page.evaluate((openCount) => {
    document.querySelectorAll('details.sec').forEach((d, i) => {
      if (i < openCount) d.setAttribute('open', '')
      else d.removeAttribute('open')
    })
  }, sidebarOpenCount)
  // Let layout settle after the style change.
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  )
  const file = path.join(outDir, name)
  await page.screenshot({ path: file, fullPage: true })
  console.log(`Wrote ${file}`)
}

async function waitForChartsIdle() {
  // ECharts renders async — wait until no canvas is mid-animation by polling
  // size stability. Cheap and good enough for static screenshots.
  await page.waitForLoadState('networkidle').catch(() => {})
}

/**
 * The Monte Carlo fan is computed in a Web Worker (see src/hooks/useMonteCarlo.ts),
 * so it isn't ready when the page first settles. Until the first result lands the
 * chart is an `aria-busy="true"` "Simulating…" placeholder; while a fresh run is in
 * flight the chart stays mounted but its wrapper flips to `aria-busy="true"` with a
 * "recalculating…" badge. Wait for the fan chart to exist AND for nothing in its
 * subtree to be busy, so the screenshot captures the settled bands.
 */
async function waitForMonteCarlo() {
  const fan = page.getByLabel('Monte Carlo fan chart')
  await fan.waitFor({ state: 'visible', timeout: 30_000 })
  await page
    .waitForFunction(
      () => {
        const el = document.querySelector('[aria-label="Monte Carlo fan chart"]')
        if (!el) return false
        // No busy ancestor (stale wrapper) and no busy placeholder anywhere.
        return !el.closest('[aria-busy="true"]') && !document.querySelector('[aria-busy="true"]')
      },
      { timeout: 30_000 },
    )
    .catch(() => {})
  // Let the final (non-animated) frame paint.
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  )
}
function delay(time) {
  return new Promise((resolve) => setTimeout(resolve, time))
}

await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
await page.getByRole('navigation', { name: 'Main views' }).waitFor({ state: 'visible' })
await page.locator('.view-wrap').first().waitFor({ state: 'visible' })
await waitForChartsIdle()
await page.waitForTimeout(800)
await shot('chrome-dashboard.png', { sidebarOpenCount: 2 })

await page.getByRole('button', { name: 'Visuals' }).click()
await page.locator('.view-wrap').first().waitFor({ state: 'visible' })
await waitForChartsIdle()
await waitForMonteCarlo()
await waitForChartsIdle()
await delay(500)
await shot('chrome-visuals.png')

await browser.close()
console.log('Done.')
