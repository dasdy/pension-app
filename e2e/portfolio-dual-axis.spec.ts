import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// "Portfolio over your lifetime" plots balances (left axis) and monthly flows (right axis) on
// one plot. The gross-salary line used to sit level with ~1.8M on the left axis, so it read as a
// balance (handoff 08 § dual axis). Both axes are now named and every right tick says "/mo".

async function expectLabelledAxes(page: Page, screenshot: string) {
  const chart = page.locator('[aria-label="Stacked portfolio by age"] [_echarts_instance_]').first()
  await chart.scrollIntoViewIfNeeded()
  await expect(chart).toBeVisible()
  const texts = chart.locator('svg text')
  await expect(texts.filter({ hasText: /^Balance \(Kč\)$/ })).toHaveCount(1)
  await expect(texts.filter({ hasText: /^Monthly \(Kč\)$/ })).toHaveCount(1)
  // The right axis draws its ticks with the "/mo" unit.
  await expect.poll(() => texts.filter({ hasText: /\/mo$/ }).count()).toBeGreaterThanOrEqual(3)
  await chart.screenshot({ path: screenshot })
}

test('desktop portfolio chart: both axes are named and the right ticks are monthly', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()
  await expectLabelledAxes(page, testInfo.outputPath('portfolio-1440.png'))
})

test('mobile portfolio chart: both axes are named and the right ticks are monthly', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expectLabelledAxes(page, testInfo.outputPath('portfolio-390.png'))
})
