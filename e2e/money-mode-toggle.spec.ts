import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Strip currency symbol + locale grouping (cs-CZ uses non-breaking spaces) to a bare number.
function parseMoney(s: string | null): number {
  return Number((s ?? '').replace(/[^\d-]/g, ''))
}

// KPI value cell = the first <dd> following the <dt> whose text is the label.
function kpiValue(page: Page, label: string): Locator {
  return page.getByRole('term').filter({ hasText: label }).locator('xpath=following-sibling::dd[1]')
}

test("Real toggle flips between today's and future money", async ({ page }) => {
  await page.goto('/')

  const group = page.getByRole('group', { name: 'Money display mode' })
  const today = group.getByRole('button', { name: /Today's/ })
  const future = group.getByRole('button', { name: /Future/ })

  // Default state: nominal (Future) is on per useAppStore.realMode initial value.
  // We don't assume which one is on — we just verify clicking flips aria-pressed.
  const initialTodayPressed = await today.getAttribute('aria-pressed')
  const initialFuturePressed = await future.getAttribute('aria-pressed')
  expect(initialTodayPressed).not.toBe(initialFuturePressed)

  await today.click()
  await expect(today).toHaveAttribute('aria-pressed', 'true')
  await expect(future).toHaveAttribute('aria-pressed', 'false')

  await future.click()
  await expect(today).toHaveAttribute('aria-pressed', 'false')
  await expect(future).toHaveAttribute('aria-pressed', 'true')
})

test('Real toggle changes KPI values, not just the button state', async ({ page }) => {
  // The aria-pressed test above proves the control flips; this one proves the toggle actually
  // re-frames the numbers. Under CZ's positive default inflation every money KPI must read strictly
  // higher in Future (nominal, escalated to the retirement year) than in Today's (deflated to now).
  await page.goto('/')

  const group = page.getByRole('group', { name: 'Money display mode' })
  const today = group.getByRole('button', { name: /Today's/ })
  const future = group.getByRole('button', { name: /Future/ })

  const LABELS = ['Total / month', 'From investments', 'Portfolio at retirement']

  await today.click()
  await expect(today).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(/in today's Kč/).first()).toBeVisible()
  const real = Object.fromEntries(
    await Promise.all(
      LABELS.map(async (l) => [l, parseMoney(await kpiValue(page, l).textContent())] as const),
    ),
  )

  await future.click()
  await expect(future).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(/first retirement year, future Kč/).first()).toBeVisible()
  const nominal = Object.fromEntries(
    await Promise.all(
      LABELS.map(async (l) => [l, parseMoney(await kpiValue(page, l).textContent())] as const),
    ),
  )

  for (const l of LABELS) {
    expect(real[l], `${l} should be positive in today's Kč`).toBeGreaterThan(0)
    expect(nominal[l], `${l}: future Kč should exceed today's Kč`).toBeGreaterThan(real[l])
  }
})
