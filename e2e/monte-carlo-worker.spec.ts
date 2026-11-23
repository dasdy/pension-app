import { expect, test } from './coverage-fixture'
import { MC_PATH_COUNT, MC_SWR_PATH_COUNT } from '../src/lib/mcConfig'

// The Monte Carlo fan + SWR search run on a Web Worker (src/lib/mcWorker.ts) so
// the ~15 stacked simulations per edit never block the main thread. The chart
// only mounts once the worker posts its first bundle back (before that the card
// shows a "Simulating…" skeleton), so a visible fan chart plus a populated
// plan-success readout proves the worker round-trip works end to end.
test('Monte Carlo fan renders from the worker and recomputes on input change', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const mcChart = page.locator('[aria-label="Monte Carlo fan chart"]')
  await mcChart.scrollIntoViewIfNeeded()
  // Visible only after the worker returns — the skeleton has no svg.
  await expect(mcChart.locator('svg')).toBeVisible()
  await expect(page.getByText(/Plan success \d+%/)).toBeVisible()
  // The success % carries its binomial sampling-error band (T3.16) unless the rate
  // pins to 0/100% (no sampling variance). At default inputs it sits mid-range.
  await expect(page.getByText(/±\d+pp/)).toBeVisible()
  // T1.12 path-count split: the displayed fan uses the full MC_PATH_COUNT, while the SWR
  // line is framed at the cheaper search count. Assert both numbers surface where expected.
  // The fan count is in the Visuals methods list, which is collapsed by default (handoff 07).
  await page.locator('details.visuals-intro > summary').click()
  await expect(page.getByText(new RegExp(`fan of ${MC_PATH_COUNT}\\b`))).toBeVisible()
  await expect(
    page.getByText(new RegExp(`separate sample of ${MC_SWR_PATH_COUNT} paths`)),
  ).toBeVisible()

  // A state change re-dispatches to the worker. Toggling the crisis switch is
  // self-contained in this card; once the recompute lands the button flips to ON
  // and the fan is still drawn.
  await page.getByRole('button', { name: /Crisis OFF/ }).click()
  await expect(page.getByRole('button', { name: /Crisis ON/ })).toBeVisible()
  await expect(mcChart.locator('svg')).toBeVisible()

  // Turning the crisis on triggers the second (crisis-off baseline) worker run that powers the
  // quantified crisis-cost readout (T3.14). It must appear with the crisis on…
  await expect(page.getByText(/Crisis cost/)).toBeVisible()
  // …and disappear again when the crisis is switched back off.
  await page.getByRole('button', { name: /Crisis ON/ }).click()
  await expect(page.getByRole('button', { name: /Crisis OFF/ })).toBeVisible()
  await expect(page.getByText(/Crisis cost/)).toHaveCount(0)
})
