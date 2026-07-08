import { expect, test } from './coverage-fixture'
import { MC_PATH_COUNT } from '../src/lib/mcConfig'

// T2.12 — the Dashboard hero leads with the Monte Carlo plan-success probability, computed on a
// headline-only worker run (no SWR search / tornado). The Dashboard is the default tab, so the
// headline resolves without navigating anywhere; before the worker returns it shows a "Simulating…"
// placeholder. A populated "Plan success N%" pill plus its reframing sentence proves the round-trip.
test('Dashboard hero shows the Monte Carlo plan-success headline', async ({ page }) => {
  await page.goto('/')

  // The placeholder cites the path count; the resolved headline replaces it with the pill + sentence.
  const pill = page.getByText(/Plan success \d+%/)
  await expect(pill).toBeVisible()
  await expect(
    page.getByText(
      new RegExp(`Across ${MC_PATH_COUNT} simulated futures your pot lasts to age \\d+`),
    ),
  ).toBeVisible()
  // The success % carries its binomial sampling-error band unless the rate pins to 0/100%. At default
  // inputs it sits mid-range, so the ±pp tag is present.
  await expect(page.getByText(/±\d+pp/)).toBeVisible()

  // The deterministic KPIs still lead the hero below the banner.
  await expect(page.getByRole('term').filter({ hasText: 'Total / month' })).toBeVisible()
})
