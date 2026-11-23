import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Handoff 12 § Copy and consistency (brand name): one name, "Pension Calculator", on desktop and
// mobile. On mobile it wraps onto the two lines the title and country line used to share; the
// country moved next to the hero figure.

/** Text fully shown: not clipped by the line clamp, and at most two lines. */
const fullyShown = (el: Locator) =>
  el.evaluate((node) => {
    const lh = parseFloat(getComputedStyle(node).lineHeight)
    return {
      clipped: node.scrollHeight > node.clientHeight + 1,
      lines: Math.round(node.clientHeight / lh),
    }
  })

async function openMenu(page: Page) {
  await page.getByRole('button', { name: /Open menu|Відкрити меню/ }).click()
  return page.getByRole('dialog')
}

test.describe('mobile 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the app bar shows the full name in EN and УКР, without clipping', async ({ page }) => {
    await page.goto('/')
    const title = page.locator('.m-brand-title')
    await expect(title).toHaveText('Pension Calculator')
    expect(await fullyShown(title)).toMatchObject({ clipped: false })
    expect((await fullyShown(title)).lines).toBeLessThanOrEqual(2)

    const menu = await openMenu(page)
    await menu.getByRole('group').getByRole('button', { name: 'УКР' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
    await page.keyboard.press('Escape')
    await expect(title).toHaveText('Пенсійний калькулятор')
    expect(await fullyShown(title)).toMatchObject({ clipped: false })
    expect((await fullyShown(title)).lines).toBeLessThanOrEqual(2)
  })

  test('the country sits beside the hero figure and follows a country switch', async ({ page }) => {
    await page.goto('/')
    const sub = page.locator('.m-hero-sub')
    await expect(sub.locator('.m-hero-country')).toHaveText('🇨🇿 Czech Republic')
    await expect(page.locator('.m-appbar')).not.toContainText('Czech Republic')

    const menu = await openMenu(page)
    await menu.getByRole('combobox').selectOption('ua')
    await page.keyboard.press('Escape')
    await expect(sub.locator('.m-hero-country')).toContainText('Ukraine')
  })
})

test('desktop uses the same name', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.locator('.brand-title')).toHaveText('Pension Calculator')
})

// Brand mark (user's decision, 2026-11-23): an SVG lifetime curve replaces the 💰 emoji.
for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`the brand mark is an SVG in terracotta, not an emoji (${viewport.width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const mark = page.locator(viewport.width > 900 ? '.brand-mark' : '.m-brand-mark')
    await expect(mark.locator('svg')).toBeVisible()
    await expect(mark).not.toContainText('💰')
    const color = await mark.evaluate((el) => getComputedStyle(el).color)
    expect(color).toBe('rgb(200, 85, 61)') // --terracotta
    await page.locator(viewport.width > 900 ? '.brand' : '.m-brand').screenshot({
      path: test.info().outputPath(`brand-${viewport.width}.png`),
    })
  })
}
