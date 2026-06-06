import { expect, test } from './coverage-fixture'

/**
 * T3.20 — the Visuals tab carries a contribution-benefit cap gauge for the active
 * country (data from `benefitGauges`): how full this year's contributions leave the
 * shared deduction pool and the state-bonus bands. For CZ that's the 48k deduction
 * pool plus the DPS 340 Kč/mo state-bonus band, so a user can see free money left
 * on the table.
 */
test('Visuals shows the CZ contribution-benefit cap gauges', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const card = page
    .getByRole('heading', { name: 'Are you capturing your country benefits?' })
    .locator('xpath=ancestor::section[1]')
  await card.scrollIntoViewIfNeeded()
  await expect(card).toBeVisible()

  // The shared tax-deduction pool gauge, with its refund caption.
  await expect(card.getByText('Tax-deduction pool')).toBeVisible()
  await expect(card.getByText(/deducted · refund ≈/)).toBeVisible()

  // The DPS state-bonus band gauge, framed as money captured per year.
  await expect(card.getByText('DPS bonus')).toBeVisible()
  await expect(card.getByText(/captured per year/).first()).toBeVisible()

  // Each gauge carries a percentage fill pill.
  await expect(card.locator('.pill').first()).toContainText('%')
})
