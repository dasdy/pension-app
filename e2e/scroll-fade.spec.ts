import type { Locator } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Handoff 07 § Copy and IA (mobile chip overflow) and 12 § Mobile (fade-edge scroll affordance),
// plus 12 § Copy and consistency (currency unit on the product compare inputs).

const edges = (strip: Locator) =>
  strip.evaluate((el) => ({
    start: el.hasAttribute('data-more-start'),
    end: el.hasAttribute('data-more-end'),
    overflows: el.scrollWidth > el.clientWidth + 1,
    mask: getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage,
  }))

test.describe('mobile chip strips', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the section nav fades only the side that has more chips', async ({ page }) => {
    await page.goto('/')
    const nav = page.locator('.m-secnav')
    await expect(nav).toBeVisible()

    // At rest the first chip is current and the strip sits at its start: more to the right only.
    await expect.poll(() => edges(nav)).toMatchObject({ overflows: true, start: false, end: true })
    expect((await edges(nav)).mask).toContain('linear-gradient')

    // Scrolled to the end: more to the left only.
    await nav.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }))
    await expect.poll(() => edges(nav)).toMatchObject({ start: true, end: false })

    // In the middle: both sides fade.
    await nav.evaluate((el) =>
      el.scrollTo({ left: (el.scrollWidth - el.clientWidth) / 2, behavior: 'instant' }),
    )
    await expect.poll(() => edges(nav)).toMatchObject({ start: true, end: true })
  })

  test('the sheet summary chips mark their clipped edge', async ({ page }) => {
    await page.goto('/')
    const chips = page.locator('.m-sheet-chips')
    await expect(chips).toBeVisible()
    // The end fade is on exactly when the chips overflow; nothing is hidden at the start.
    await expect
      .poll(async () => {
        const e = await edges(chips)
        return e.end === e.overflows && !e.start
      })
      .toBe(true)
  })

  test('compare tiles show the currency on the monthly amount', async ({ page }) => {
    await page.goto('/')
    const input = page.locator('.compare-card .num-wrap').first()
    await input.scrollIntoViewIfNeeded()
    await expect(input.locator('.num-suffix')).toHaveText('Kč')
  })
})

test('desktop compare tiles show the currency on the monthly amount', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const suffixes = page.locator('.compare-card .num-wrap .num-suffix')
  await expect(suffixes.first()).toBeVisible()
  const n = await page.locator('.compare-card').count()
  expect(n).toBeGreaterThan(0)
  await expect(suffixes).toHaveCount(n)
  await expect(suffixes.first()).toHaveText('Kč')
})
