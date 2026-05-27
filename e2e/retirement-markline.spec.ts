import type { Locator } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// ECharts (SVG renderer) draws the retirement markLine as a dashed <path>, stroked with the
// terracotta accent (#c8553d, see stackedPortfolio / compoundWedge). #c8553d is also used as a
// solid product accent / wedge fill, so the dashed stroke is what uniquely identifies the markLine.
const RETIREMENT_LINE = 'path[stroke="#c8553d"][stroke-dasharray]'

async function lineCenterX(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('missing bounding box')
  return box.x + box.width / 2
}

test('retirement mark line aligns with retirement age on lifetime charts', async ({ page }) => {
  await page.goto('/')

  // Use an even retirement age: the age x-axis auto-thins to even labels, so 54 (and the far
  // reference 74) are rendered as <text>, but an odd age like 53 would not be.
  await page.getByLabel('Current age', { exact: true }).fill('20')
  await page.getByLabel('Retirement age', { exact: true }).fill('54')
  await page.getByLabel('Retirement age', { exact: true }).blur()

  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  for (const ariaLabel of ['Stacked portfolio by age', 'Compound wedge'] as const) {
    const chart = page.locator(`[aria-label="${ariaLabel}"]`)
    await chart.scrollIntoViewIfNeeded()
    await expect(chart.locator('svg')).toBeVisible()

    const markX = await lineCenterX(chart.locator(RETIREMENT_LINE).first())
    const age54X = await lineCenterX(chart.locator('text', { hasText: /^54$/ }).first())
    const age74X = await lineCenterX(chart.locator('text', { hasText: /^74$/ }).first())

    expect(Math.abs(markX - age54X)).toBeLessThan(8)
    expect(Math.abs(markX - age74X)).toBeGreaterThan(20)
  }
})
