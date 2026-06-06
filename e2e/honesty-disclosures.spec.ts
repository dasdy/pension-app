import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

async function gotoVisuals(page: Page) {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()
}

async function gotoAssumptions(page: Page) {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Assumptions' })
    .click()
}

test('Visuals: replacement gauge subtitle discloses the simplified single-person payroll model', async ({
  page,
}) => {
  await gotoVisuals(page)
  await expect(page.getByText('Will it actually be enough?')).toBeVisible()
  await expect(
    page.getByText(/Net pay uses the simplified single-person .* payroll model\./),
  ).toBeVisible()
})

test('Visuals: Monte Carlo subtitle discloses per-path inflation deflation in real mode', async ({
  page,
}) => {
  await gotoVisuals(page)
  // Default is real mode + CZ has inflation volatility, so the caveat applies once
  // the async MC worker resolves (mc?.inflationVol becomes non-null).
  await expect(page.getByText(/each path is deflated by its own simulated inflation/)).toBeVisible({
    timeout: 15_000,
  })
})

test('Assumptions: US payroll bullet flags the California sub-national pinning', async ({
  page,
}) => {
  await gotoAssumptions(page)
  await page.getByLabel('Country', { exact: true }).selectOption('us')
  await expect(
    page.getByText(/State tax is modelled as California even though the default/),
  ).toBeVisible()
})

test('Assumptions: Canada payroll bullet flags the Ontario sub-national pinning', async ({
  page,
}) => {
  await gotoAssumptions(page)
  await page.getByLabel('Country', { exact: true }).selectOption('ca')
  await expect(
    page.getByText(/Provincial tax is modelled as Ontario even though the default/),
  ).toBeVisible()
})

test('Assumptions: Czech payroll bullet has no sub-national pinning note', async ({ page }) => {
  await gotoAssumptions(page)
  // CZ (default) defines no subnationalNote, so neither pinning caveat should appear.
  await expect(page.getByText(/modelled as California/)).toHaveCount(0)
  await expect(page.getByText(/modelled as Ontario/)).toHaveCount(0)
})
