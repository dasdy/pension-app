import { expect, test } from './coverage-fixture'

/**
 * T3.31 — the optimistic-assumption caveats that were previously only in (i)
 * popovers must also be stated on the Assumptions tab, so a user who never opens
 * a popover still sees them: (a) estimated tax refunds are reinvested in full,
 * and (b) some products' withdrawal tax is a blended stand-in (DE bAV, PT
 * IRS-Jovem are named as examples).
 */
test('assumptions tab surfaces refund-reinvestment and blended-tax caveats', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Assumptions' })
    .click()
  // Assumptions is React.lazy — wait for the bottom-most section to lay out.
  await expect(page.getByRole('heading', { name: 'General limitations' })).toBeVisible()

  const refund = page.getByText('Tax refunds are assumed reinvested')
  await expect(refund).toBeVisible()
  // The optimism is stated explicitly, not buried.
  await expect(refund).toContainText('reinvest')

  const blended = page.locator('li', { hasText: 'blended stand-in' })
  await expect(blended).toBeVisible()
  // DE bAV and PT IRS-Jovem are linked as the worked examples.
  await expect(blended.locator('button.glossary-link', { hasText: 'bAV' })).toBeVisible()
  await expect(blended.locator('button.glossary-link', { hasText: 'IRS-Jovem' })).toBeVisible()
})
