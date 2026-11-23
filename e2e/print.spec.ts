import { expect, test } from './coverage-fixture'

// Handoff 07 § Desktop layout: the desktop frame scrolls inside its columns, so printing came
// out blank below the fold. In print media the results column flows at full height.

async function openVisuals(page: import('@playwright/test').Page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()
  await expect(page.locator('figure[data-chart="money-flow-sankey"]')).toBeAttached()
}

test('print: the results column flows, with no controls or inputs column', async ({ page }) => {
  await openVisuals(page)
  await page.emulateMedia({ media: 'print' })

  const main = page.locator('#main-content')
  const box = await main.evaluate((el) => ({
    scroll: el.scrollHeight,
    client: el.clientHeight,
    overflow: getComputedStyle(el).overflowY,
  }))
  expect(box.overflow).toBe('visible')
  expect(box.client).toBeGreaterThanOrEqual(box.scroll - 1) // nothing hidden behind a scroller

  // The last card is laid out (not clipped to zero by an ancestor).
  const last = main.locator('section.card').last()
  expect((await last.boundingBox())!.height).toBeGreaterThan(0)

  await expect(page.locator('.topbar-actions')).toBeHidden()
  await expect(page.locator('.tab-bar')).toBeHidden()
  await expect(page.getByRole('complementary', { name: /inputs/i })).toBeHidden()
})

test('print: dark theme prints light', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await openVisuals(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('print: the Visuals tab prints to several PDF pages', async ({ page }, testInfo) => {
  await openVisuals(page)
  await page.emulateMedia({ media: 'print' })
  const pdf = await page.pdf({ format: 'A4', printBackground: true })
  await (await import('node:fs/promises')).writeFile(testInfo.outputPath('visuals.pdf'), pdf)
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
  expect(pages).toBeGreaterThan(3)
})
