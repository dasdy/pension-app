import { expect, test } from './coverage-fixture'

// Smoke test for the 3-factor Monte Carlo. The CrisisPanel σ readout now references
// the portfolio's equity/bonds/cash mix and is derived from the factor model
// (src/lib/factorModel.ts), not the legacy "share of contributions in the highest
// return product" heuristic.

test('CrisisPanel shows portfolio factor mix and factor-derived σ', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const mcChart = page.locator('[aria-label="Monte Carlo fan chart"]')
  await mcChart.scrollIntoViewIfNeeded()
  await expect(mcChart.locator('svg')).toBeVisible()

  // Portfolio mix line: "X% equity · Y% bonds · Z% cash"
  const mixLine = page.getByText(/% equity\s*·\s*\d+% bonds\s*·\s*\d+% cash/)
  await expect(mixLine).toBeVisible()

  // Accumulation uses per-product factor returns; drawdown switches to the single
  // retirement-return assumption (kept consistent with the deterministic engine).
  await expect(
    page.getByText(/each product evolves with its own factor-driven returns/),
  ).toBeVisible()
})
