import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// The desktop `SensitivityTornado` and the `MobileTornado` both render `src/lib/tornado.ts`.
// These checks keep them from drifting apart again: same rows, same order, same deltas, and
// a replacement-ratio bar that is visibly drawn on both (the desktop once floored its scale at
// 50 pp, which drew a few-pp change as a sliver).

const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }

async function openDesktopVisuals(page: Page) {
  await page.setViewportSize(DESKTOP)
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()
}

async function setMoneyMode(page: Page, mode: RegExp) {
  const button = page.getByRole('group', { name: 'Money display mode' }).getByRole('button', {
    name: mode,
  })
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
}

const desktopTornado = (page: Page) =>
  page.locator('figure').filter({ has: page.locator('.tornado-row') })

const mobileTornado = (page: Page) =>
  page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Which input changes the result most?' }) })
    .locator('figure')

/** Row ids and delta cells from the tornado's screen-reader table. */
async function readTable(figure: Locator) {
  const rows = figure.locator('table tbody tr')
  await expect(rows.first()).toBeAttached()
  return rows.evaluateAll((trs) =>
    trs.map((tr) => ({
      id: tr.getAttribute('data-tornado-row'),
      cells: Array.from(tr.querySelectorAll('td')).map((td) => td.textContent?.trim()),
    })),
  )
}

/** Width of the replacement row's drawn bar as a share of one half of the chart. */
async function replacementBarShare(row: Locator, halfWidth: (row: Locator) => Promise<number>) {
  const widths = await row
    .locator('[data-side]')
    .evaluateAll((bars) => bars.map((b) => b.getBoundingClientRect().width))
  return Math.max(...widths) / (await halfWidth(row))
}

test('desktop and mobile tornado show the same rows, order and deltas (nominal)', async ({
  page,
}) => {
  await openDesktopVisuals(page)
  // Three years to retirement: the salary-path flip moves the replacement ratio by a few pp.
  await page.getByLabel('Current age', { exact: true }).fill('50')
  await page.getByLabel('Current age', { exact: true }).blur()
  await setMoneyMode(page, /Future/)

  const desktop = desktopTornado(page)
  await expect(desktop).toBeVisible()
  const desktopRows = await readTable(desktop)
  expect(desktopRows.map((r) => r.id)).toEqual([
    'retire',
    'return',
    'contrib',
    'start',
    'inflation',
    'contribIndexation',
  ])

  const desktopRepl = desktop.locator('[data-tornado-row="salaryPath"]')
  await expect(desktopRepl).toBeVisible()
  // Desktop full scale is the track: the half minus the value-label gutter on its outer edge.
  const desktopShare = await replacementBarShare(desktopRepl, (row) =>
    row
      .locator('.tornado-track')
      .first()
      .evaluate((el) => el.getBoundingClientRect().width),
  )

  // Same persisted inputs, mobile layout.
  await page.setViewportSize(MOBILE)
  const mobile = mobileTornado(page)
  await expect(mobile).toBeVisible()
  expect(await readTable(mobile)).toEqual(desktopRows)

  const mobileRepl = mobile.locator('[data-tornado-row="salaryPath"]')
  await expect(mobileRepl).toBeVisible()
  const mobileShare = await replacementBarShare(
    mobileRepl,
    async (row) =>
      (await row
        .locator('.m-tornado-bar-track')
        .evaluate((el) => el.getBoundingClientRect().width)) / 2,
  )

  // A single-sided change at or above the 0.5 pp floor fills its half on both layouts.
  expect(desktopShare).toBeGreaterThan(0.9)
  expect(mobileShare).toBeGreaterThan(0.9)
})

test('desktop and mobile tornado agree on the inflation-σ row (real mode)', async ({ page }) => {
  await openDesktopVisuals(page)
  await setMoneyMode(page, /Today's/)

  const desktop = desktopTornado(page)
  // The σ row lands once the Monte Carlo worker posts back.
  await expect(desktop.locator('tr[data-tornado-row="inflationSigma"]')).toBeAttached()
  const desktopRows = await readTable(desktop)
  expect(desktopRows.at(-1)!.id).toBe('inflationSigma')
  // The replacement-ratio row is a nominal benchmark only.
  await expect(desktop.locator('[data-tornado-row="salaryPath"]')).toHaveCount(0)

  await page.setViewportSize(MOBILE)
  const mobile = mobileTornado(page)
  await expect(mobile.locator('tr[data-tornado-row="inflationSigma"]')).toBeAttached()
  expect(await readTable(mobile)).toEqual(desktopRows)
  await expect(mobile.locator('[data-tornado-row="inflationSigma"]').first()).toContainText(
    'no swings',
  )
})
