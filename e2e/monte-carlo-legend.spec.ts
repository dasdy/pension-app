import { expect, test } from './coverage-fixture'

// Regression: toggling "P05–P95" in the Monte Carlo legend used to hide only
// the stack base. The delta series stayed visible and re-stacked from 0, so the
// outer band's filled area was still drawn (just anchored at the x-axis instead
// of at p05). Both band areas use fill="rgb(74,107,138)" in the SVG output. The
// legend swatches share that rgb and the stack bases draw it at opacity 0, so
// count only visible, plot-wide paths.
const BAND_FILL = 'rgb(74,107,138)'

test('Monte Carlo P05–P95 legend toggle hides the whole outer band', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const mcChart = page.locator('[aria-label="Monte Carlo fan chart"]')
  await mcChart.scrollIntoViewIfNeeded()
  await expect(mcChart.locator('svg')).toBeVisible()

  const bandCount = () =>
    mcChart.evaluate(
      (root, fill) =>
        [...root.querySelectorAll('svg path')].filter(
          (el) =>
            el.getAttribute('fill') === fill &&
            Number(el.getAttribute('fill-opacity') ?? 1) > 0 &&
            el.getBoundingClientRect().width > 100,
        ).length,
      BAND_FILL,
    )

  // Two band areas by default (outer P05–P95, inner P25–P75).
  await expect.poll(bandCount).toBe(2)

  // Toggle the outer band off — both halves of its stack must disappear,
  // leaving only the inner P25–P75 band.
  await mcChart.getByText('P05–P95', { exact: true }).click()
  await expect.poll(bandCount).toBe(1)
})
