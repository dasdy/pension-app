import { expect, test } from './coverage-fixture'

/**
 * T2.9 — the Visuals tab carries a Monte Carlo *income* spread card: the same
 * simulated retirement pots translated into monthly income through the plan's
 * draw rule, plus the fixed state-pension floor. It mounts on the same worker
 * gate as the fan chart / retirement-wealth card and follows the money-mode toggle.
 */
test('MC income-percentile card renders and follows the money-mode toggle', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  // Wait for the worker round-trip (the fan chart svg is the gate).
  await expect(page.locator('[aria-label="Monte Carlo fan chart"] svg')).toBeVisible()

  const card = page.locator('section.card', {
    hasText: 'What monthly income might that pot deliver?',
  })
  await card.scrollIntoViewIfNeeded()
  await expect(card).toBeVisible()

  // Percentile table headers.
  for (const h of ['5th', '25th', 'Median', '75th', '95th']) {
    await expect(card.getByText(h, { exact: true })).toBeVisible()
  }

  // The framing sentence places the dashboard figure within the simulated spread.
  await expect(card.getByText(/total monthly income at retirement could range from/)).toBeVisible()

  // Subtitle reflects the active money mode and swaps on toggle.
  await page.getByRole('button', { name: /Today's/ }).click()
  await expect(card.getByText(/Shown in today's/)).toBeVisible()
  await page.getByRole('button', { name: /Future/ }).click()
  await expect(card.getByText(/Shown in future/)).toBeVisible()
})
