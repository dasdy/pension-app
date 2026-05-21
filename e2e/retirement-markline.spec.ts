import type { Locator } from '@playwright/test'
import { expect, test } from './coverage-fixture'

/** ECharts markLine for retirement uses stroke #c8553d (see stackedPortfolio / compoundWedge). */
const RETIREMENT_LINE = 'line[stroke="#c8553d"]'

async function lineCenterX(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('missing bounding box')
  return box.x + box.width / 2
}

test('retirement mark line aligns with retirement age on lifetime charts', async ({ page }) => {
  await page.goto('/')

  await page.getByLabel('Current age', { exact: true }).fill('20')
  await page.getByLabel('Retirement age', { exact: true }).fill('53')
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
    const age53X = await lineCenterX(chart.locator('text', { hasText: /^53$/ }).first())
    const age73X = await lineCenterX(chart.locator('text', { hasText: /^73$/ }).first())

    expect(Math.abs(markX - age53X)).toBeLessThan(8)
    expect(Math.abs(markX - age73X)).toBeGreaterThan(20)
  }
})
