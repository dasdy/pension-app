import { expect, test } from './coverage-fixture'

/**
 * T3.21 — the Visuals tab carries a retirement-date wealth distribution card,
 * built from the Monte Carlo band at `yearsToRetire`: the percentile spread of
 * the portfolio at the retirement date plus a sentence placing the deterministic
 * dashboard figure within that spread. It only mounts once the worker returns a
 * bundle (same gate as the fan chart).
 */
test('retirement-date wealth distribution card renders from the MC band', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  // Wait for the worker round-trip (the fan chart svg is the gate).
  await expect(page.locator('[aria-label="Monte Carlo fan chart"] svg')).toBeVisible()

  const card = page.locator('section.card', { hasText: 'How big might the pot be at age' })
  await card.scrollIntoViewIfNeeded()
  await expect(card).toBeVisible()

  // Percentile table headers.
  for (const h of ['5th', '25th', 'Median', '75th', '95th']) {
    await expect(card.getByText(h, { exact: true })).toBeVisible()
  }
  // The framing sentence ties the dashboard figure into the simulated spread.
  await expect(
    card.getByText(/The dashboard's single figure of .* sits .* of that spread/),
  ).toBeVisible()
})
