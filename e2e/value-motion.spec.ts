import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Handoff 12 § Motion: the hero figures count to their new value and flash once when an input
// changes them; with reduced motion they change instantly. (playwright.config.ts runs every other
// spec with reducedMotion: 'reduce', so their text reads never catch a mid-tween value.)

const parseMoney = (s: string | null) => Number((s ?? '').replace(/[^\d]/g, ''))

async function setRetireAge(page: Page, age: number) {
  const input = page.getByRole('spinbutton', { name: 'Retirement age' }).first()
  await input.fill(String(age))
  await input.press('Tab')
}

test.describe('with motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })

  test('the hero total counts through intermediate values, then lands exactly', async ({
    page,
  }) => {
    await page.goto('/')
    const total = page.locator('.kpi-value.big .tween-number')
    await expect(total).toBeVisible()
    const before = parseMoney(await total.textContent())

    // Sample the text every frame while the change plays out.
    const samples = page.evaluate(
      () =>
        new Promise<string[]>((resolve) => {
          const el = document.querySelector('.kpi-value.big .tween-number')!
          const seen: string[] = []
          const t0 = performance.now()
          requestAnimationFrame(function tick() {
            seen.push(el.textContent ?? '')
            if (performance.now() - t0 < 900) requestAnimationFrame(tick)
            else resolve(seen)
          })
        }),
    )
    await setRetireAge(page, 60)
    const seen = (await samples).map(parseMoney)
    const after = parseMoney(await total.textContent())

    expect(after).not.toBe(before)
    const between = seen.filter((v) => v > Math.min(before, after) && v < Math.max(before, after))
    expect(between.length, 'saw intermediate values').toBeGreaterThan(0)
    await expect(total).toHaveClass(/value-changed/)
    // It settles on the exact figure.
    await expect.poll(async () => parseMoney(await total.textContent())).toBe(after)
  })
})

test.describe('reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })

  test('the hero total jumps straight to the new value without a flash', async ({ page }) => {
    await page.goto('/')
    const total = page.locator('.kpi-value.big .tween-number')
    await expect(total).toBeVisible()
    const before = await total.textContent()
    await setRetireAge(page, 60)
    await expect(total).not.toHaveText(before ?? '')
    await expect(total).not.toHaveClass(/value-changed/)
  })
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' })

  test('the mobile hero total and chips use the same tween', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.m-hero-total .tween-number')).toBeVisible()
    await expect(page.locator('.m-hero-chip .v .tween-number')).toHaveCount(3)
  })
})
