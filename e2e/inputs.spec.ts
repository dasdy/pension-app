import { expect, test } from './coverage-fixture'

test('changing a product monthly contribution updates the portfolio KPI', async ({ page }) => {
  await page.goto('/')

  // "Portfolio at retirement" sits in a KPI block — grab its numeric sibling.
  const portfolioLabel = page.getByRole('term').filter({ hasText: 'Portfolio at retirement' })
  await expect(portfolioLabel).toBeVisible()
  const portfolioValue = portfolioLabel.locator('xpath=following-sibling::dd[1]')
  const before = (await portfolioValue.textContent())?.trim() ?? ''

  // Bump the first compare-card monthly contribution.
  const firstMonthly = page.getByLabel(/monthly contribution$/i).first()
  await firstMonthly.fill('9999')
  await firstMonthly.blur()

  await expect.poll(async () => (await portfolioValue.textContent())?.trim()).not.toBe(before)
})
