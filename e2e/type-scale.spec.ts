import type { Locator } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Handoff 11 step 2 (type scale), step 4 (mono spacing) and step 5 (headings).

test.use({ viewport: { width: 1440, height: 900 } })

const px = (el: Locator, prop: 'fontSize' | 'fontWeight') =>
  el.evaluate((node, p) => parseFloat(getComputedStyle(node)[p]), prop)

test('every tab has a real h1, a size step above its card headings', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation')
  for (const tab of ['Dashboard', 'Visuals', 'Assumptions', 'FAQ']) {
    await nav.getByRole('button', { name: tab, exact: true }).click()
    const h1 = page.locator('main h1').first()
    await expect(h1).toBeVisible()
    const h2 = page.locator('main h2.chart-card-title').first()
    await expect(h2).toBeAttached()
    const [h1Size, h2Size, h1Weight] = [
      await px(h1, 'fontSize'),
      await px(h2, 'fontSize'),
      await px(h1, 'fontWeight'),
    ]
    expect(h1Size, tab).toBe(22)
    expect(h2Size, tab).toBe(16)
    expect(h1Weight, tab).toBeGreaterThanOrEqual(600)
    // h1 → h2 is a real step (≥ 1.25), not a weight-only distinction.
    expect(h1Size / h2Size, tab).toBeGreaterThanOrEqual(1.25)
  }
})

test('the dashboard h1 is a heading, not a 12px uppercase label', async ({ page }) => {
  await page.goto('/')
  const h1 = page.getByRole('heading', { level: 1, name: 'Your projected retirement income' })
  await expect(h1).toBeVisible()
  expect(await h1.evaluate((el) => getComputedStyle(el).textTransform)).toBe('none')
})

test('mono money keeps its no-break gaps narrower than a digit', async ({ page }) => {
  await page.goto('/')
  const net = page.locator('.num.derived-value').first()
  await expect(net).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const widths = await net.evaluate((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const gaps: number[] = []
    const digits: number[] = []
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent ?? ''
      for (let i = 0; i < text.length; i++) {
        const r = document.createRange()
        r.setStart(n, i)
        r.setEnd(n, i + 1)
        const w = r.getBoundingClientRect().width
        if (/[\u00a0\u202f]/.test(text[i])) gaps.push(w)
        else if (/\d/.test(text[i])) digits.push(w)
      }
    }
    return { gaps, digit: digits[0] }
  })
  // "40 738 Kč": the group separator and the gap before the unit.
  expect(widths.gaps.length).toBeGreaterThanOrEqual(2)
  for (const g of widths.gaps) expect(g).toBeLessThan(widths.digit * 0.75)
})
