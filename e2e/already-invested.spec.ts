import { expect, test } from './coverage-fixture'

test('"Already invested" raises the portfolio KPI', async ({ page }) => {
  await page.goto('/')

  const portfolioLabel = page.getByRole('term').filter({ hasText: 'Portfolio at retirement' })
  await expect(portfolioLabel).toBeVisible()
  const portfolioValue = portfolioLabel.locator('xpath=following-sibling::dd[1]')
  const before = (await portfolioValue.textContent())?.trim() ?? ''

  // Use the first "Already invested" input — it belongs to the first product row.
  const firstInitial = page.getByLabel('Already invested').first()
  await firstInitial.fill('1000000')
  await firstInitial.blur()

  await expect.poll(async () => (await portfolioValue.textContent())?.trim()).not.toBe(before)
})
