import type { Locator, Page, TestInfo } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Handoff 11 §1–2: the УКР UI renders in the app's own fonts (Inter + JetBrains Mono Cyrillic
// subsets), and the hero total is one dominant line in Inter tabular figures, never wrapped.

async function switchToUk(page: Page) {
  await page
    .getByRole('group', { name: 'Language' })
    .first()
    .getByRole('button', { name: 'УКР' })
    .click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
}

/** Number of visual lines the element's text occupies. */
function lineCount(el: Locator) {
  return el.evaluate((node) => {
    const range = document.createRange()
    range.selectNodeContents(node)
    const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
    return tops.size
  })
}

/** Families whose Cyrillic `@font-face` has actually been downloaded and is in use. */
function loadedCyrillicFamilies(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts]
      .filter((f) => f.status === 'loaded' && /U\+0?400-0?45F/i.test(f.unicodeRange))
      .map((f) => f.family.replace(/['"]/g, ''))
  })
}

async function capture(page: Page, testInfo: TestInfo, name: string) {
  const shot = testInfo.outputPath(`${name}.png`)
  await page.screenshot({ path: shot })
  await testInfo.attach(name, { path: shot, contentType: 'image/png' })
}

test.describe('desktop 1440×900', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('hero total is one line of Inter tabular figures, in EN and УКР', async ({
    page,
  }, testInfo) => {
    await page.goto('/')
    const total = page.locator('.kpi-value.big')
    await expect(total).toBeVisible()
    await capture(page, testInfo, 'dashboard-en')

    const style = await total.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { family: cs.fontFamily, numeric: cs.fontVariantNumeric, size: cs.fontSize }
    })
    expect(style.family).toMatch(/^"?Inter/)
    expect(style.numeric).toContain('tabular-nums')
    expect(parseFloat(style.size)).toBeGreaterThanOrEqual(44)
    expect(await lineCount(total)).toBe(1)

    await switchToUk(page)
    await expect(total).toBeVisible()
    await capture(page, testInfo, 'dashboard-uk')
    expect(await lineCount(total)).toBe(1)

    const families = await loadedCyrillicFamilies(page)
    expect(families).toContain('Inter')

    // Pills keep "Успіх плану 63%" on one line.
    await expect(page.getByText(/^Успіх плану \d+%$/)).toBeVisible({ timeout: 30_000 })
    // …and the sampling error beside it doesn't split into "±2 / в.п.".
    for (const el of await page.locator('.pill, .sampling-se').all()) {
      if (await el.isVisible()) expect(await lineCount(el)).toBe(1)
    }
  })

  test('Czech diacritics come from Inter latin-ext, not a fallback', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.kpi-value.big')).toBeVisible()
    const families = await page.evaluate(async () => {
      await document.fonts.ready
      return [...document.fonts]
        .filter((f) => f.status === 'loaded' && /U\+0?100-0?2BA/i.test(f.unicodeRange))
        .map((f) => f.family.replace(/['"]/g, ''))
    })
    expect(families).toContain('Inter')
  })
})

test.describe('mobile 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('mobile hero total is one line, in EN and УКР', async ({ page }, testInfo) => {
    await page.goto('/')
    const total = page.locator('.m-hero-total')
    await expect(total).toBeVisible()
    await capture(page, testInfo, 'mobile-en')
    expect(await lineCount(total)).toBe(1)
    expect(await total.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"?Inter/)

    // The mobile menu carries the language switch.
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page
      .getByRole('dialog', { name: 'App menu' })
      .getByRole('group', { name: 'Language' })
      .getByRole('button', { name: 'УКР' })
      .click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Меню застосунку' })).toHaveCount(0)
    await expect(total).toBeVisible()
    await capture(page, testInfo, 'mobile-uk')
    expect(await lineCount(total)).toBe(1)
    expect(await loadedCyrillicFamilies(page)).toContain('Inter')
  })
})
