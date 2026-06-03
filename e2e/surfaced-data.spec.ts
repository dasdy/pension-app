import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

async function gotoVisuals(page: Page) {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()
}

test('Visuals: plan-success rate and survival-by-age curve render', async ({ page }) => {
  await gotoVisuals(page)
  // Success rate is surfaced via the PlanSuccessReadout pill (MC worker is async).
  await expect(page.locator('.pill', { hasText: /^Plan success \d+%/ })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByText('Will the money still be there at each age?')).toBeVisible()
  await expect(page.getByLabel('Portfolio survival by age')).toBeVisible()
})

test('Visuals: lifetime totals card shows tax, fees, and state support', async ({ page }) => {
  await gotoVisuals(page)
  await expect(page.getByText('What it costs — and what you got for free')).toBeVisible()
  await expect(page.getByText('Lifetime withdrawal tax', { exact: true })).toBeVisible()
  await expect(page.getByText('State + employer support', { exact: true })).toBeVisible()
})

test('Visuals: strategy comparison table lists all three sequencing strategies', async ({
  page,
}) => {
  await gotoVisuals(page)
  await expect(page.getByText('Does the draining order change your tax bill?')).toBeVisible()
  const table = page
    .locator('table.snapshot-table')
    .filter({ has: page.getByText('After-tax / mo') })
  await expect(table.getByText('Pro-rata')).toBeVisible()
  await expect(table.getByText('Taxable first')).toBeVisible()
  await expect(table.getByText('Lowest-tax first')).toBeVisible()
})
