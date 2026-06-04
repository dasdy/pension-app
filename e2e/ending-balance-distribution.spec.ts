import { expect, test } from './coverage-fixture'

// T1.9 UI: the Visuals tab renders an ending-balance distribution (terminal-wealth
// histogram) fed by MonteCarloResult.endingBalances, plus a percentile readout. The
// card only mounts once the Monte Carlo worker has returned (mc !== null), so we wait
// on the upstream fan chart first.
test('Visuals shows the Monte Carlo ending-balance distribution + readout', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  // MC has to finish for the depletion-driven cards to appear.
  await expect(page.locator('[aria-label="Monte Carlo fan chart"] svg')).toBeVisible()

  const histogram = page.locator('[aria-label="Ending-balance distribution"]')
  await histogram.scrollIntoViewIfNeeded()
  await expect(histogram.locator('svg')).toBeVisible()

  // The percentile readout renders a Median column and a framing sentence that
  // names the simulated-path count — assert both so the readout can't silently break.
  const card = page.locator('section', { hasText: 'What might be left at age' })
  await expect(card.getByText('Median', { exact: true })).toBeVisible()
  await expect(card.getByText(/simulated paths|paths end with nothing/)).toBeVisible()
})
