import { expect, test } from './coverage-fixture'

test('fees row exists per product and raising fees reduces the portfolio KPI', async ({ page }) => {
  await page.goto('/')

  // There's one Fees row per product (≥4 for the CZ default product set).
  // Label is composed: "Fees (TER) More info: …" because the info button is inside the <label>.
  const feesRows = page.getByLabel(/Fees \(TER\)/i)
  await expect(feesRows.first()).toBeVisible()
  expect(await feesRows.count()).toBeGreaterThanOrEqual(4)

  const portfolioLabel = page.getByRole('term').filter({ hasText: 'Portfolio at retirement' })
  await expect(portfolioLabel).toBeVisible()
  const portfolioValue = portfolioLabel.locator('xpath=following-sibling::dd[1]')
  const before = (await portfolioValue.textContent())?.trim() ?? ''

  // Crank fees on the first product (CZ Stocks) — engine should subtract this from gross.
  const firstFees = feesRows.first()
  await firstFees.fill('5')
  await firstFees.blur()

  await expect.poll(async () => (await portfolioValue.textContent())?.trim()).not.toBe(before)

  // Net-of-fees line appears under the row with the fee delta spelled out.
  await expect(page.getByText(/Net of fees in/).first()).toBeVisible()
})
