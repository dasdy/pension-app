import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// ECharts 6's built-in palette (echarts/lib/visual/tokens.js). A series that only sets
// areaStyle/lineStyle colours used to get its legend icon from this palette, so the legend
// disagreed with the marks (blue/lime legend dots over slate bands). None of these should
// appear in any chart now that every chart gets the brand theme.
const ECHARTS_DEFAULT_PALETTE = [
  '#5070dd',
  '#b6d634',
  '#505372',
  '#ff994d',
  '#0ca8df',
  '#ffd10a',
  '#fb628b',
  '#785db0',
  '#3fbe95',
]
const asRgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')})`
const FORBIDDEN = new Set(ECHARTS_DEFAULT_PALETTE.flatMap((h) => [h, asRgb(h)]))

/** Every fill/stroke in a chart, normalised, plus the chart's aria label for the message. */
async function chartPaints(chart: Locator): Promise<string[]> {
  return chart.evaluate((root) =>
    [...root.querySelectorAll('svg *')].flatMap((el) =>
      ['fill', 'stroke'].map((a) => (el.getAttribute(a) ?? '').toLowerCase().replace(/\s/g, '')),
    ),
  )
}

/** Fill of the legend icon drawn just before the legend label (SVG output is flat). */
async function legendIcon(chart: Locator, label: string) {
  const text = chart.locator('svg text', { hasText: new RegExp(`^${label}$`) }).first()
  return text.evaluate((el) => {
    const icon = el.previousElementSibling
    return { fill: icon?.getAttribute('fill'), opacity: icon?.getAttribute('fill-opacity') }
  })
}

/**
 * Sweep each ECharts host div (stable across re-renders, unlike its <svg>, which the
 * renderer replaces when a late Monte Carlo result lands).
 */
async function expectNoDefaultPalette(page: Page) {
  const charts = page.locator('[_echarts_instance_]')
  const n = await charts.count()
  expect(n).toBeGreaterThan(3)
  for (let i = 0; i < n; i++) {
    const chart = charts.nth(i)
    await chart.scrollIntoViewIfNeeded()
    const label = await chart.evaluate((el) =>
      el.closest('[aria-label]')?.getAttribute('aria-label'),
    )
    await expect
      .poll(async () => (await chartPaints(chart)).filter((c) => FORBIDDEN.has(c)), {
        message: `default-palette colours in "${label}"`,
      })
      .toEqual([])
  }
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('chart legends match their marks; no default ECharts colours', async ({ page }, info) => {
    await page.goto('/')
    await page
      .getByRole('navigation', { name: 'Main views' })
      .getByRole('button', { name: 'Visuals' })
      .click()

    const mc = page.locator('[aria-label="Monte Carlo fan chart"]')
    await mc.scrollIntoViewIfNeeded()
    await expect(mc.locator('svg')).toBeVisible()
    // Bands are slate at alpha; the legend uses the same swatches as the tooltip.
    expect(await legendIcon(mc, 'P05–P95')).toEqual({ fill: 'rgb(74,107,138)', opacity: '0.55' })
    expect(await legendIcon(mc, 'P25–P75')).toEqual({ fill: 'rgb(74,107,138)', opacity: '0.85' })
    expect((await legendIcon(mc, 'Median')).fill).toBe('#4a6b8a')
    expect((await legendIcon(mc, 'Deterministic')).fill).toBe('#1f1d1a')

    const wedge = page.locator('[aria-label="Compound wedge"]')
    await wedge.scrollIntoViewIfNeeded()
    await expect(wedge.locator('svg')).toBeVisible()
    expect((await legendIcon(wedge, 'Contributions')).fill).toBe('#c8553d')
    expect((await legendIcon(wedge, 'Growth')).fill).toBe('#6b8e4e')
    expect((await legendIcon(wedge, 'Total')).fill).toBe('#1f1d1a')

    await expectNoDefaultPalette(page)

    // Review aids (in the HTML report / test-results): the two fixed legends.
    for (const [name, chart] of [
      ['mc', mc],
      ['wedge', wedge],
    ] as const) {
      await chart.scrollIntoViewIfNeeded()
      const path = info.outputPath(`${name}.png`)
      await chart.screenshot({ path })
      await info.attach(name, { path, contentType: 'image/png' })
    }
  })
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('mobile canvas charts use no default ECharts colours', async ({ page }) => {
    await page.goto('/')
    // The fan chart mounts once the Monte Carlo worker answers; wait so it's part of the sweep.
    await expect(page.locator('[aria-label="Monte Carlo fan chart"] svg')).toBeAttached()
    await expectNoDefaultPalette(page)
  })
})
