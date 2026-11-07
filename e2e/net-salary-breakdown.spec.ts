import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

test('net salary breakdown bar renders with segments, legend, and total', async ({ page }) => {
  await page.goto('/')

  const breakdown = page.locator('.salary-breakdown')
  await expect(breakdown).toBeVisible()

  // Header + total
  await expect(breakdown.getByText('Net salary breakdown')).toBeVisible()
  const total = breakdown.locator('.salary-breakdown-total')
  await expect(total).toBeVisible()
  await expect(total).not.toHaveText('—')

  // Default CZ products with non-zero contributions → at least one product segment, plus necessary + discretionary.
  const segments = breakdown.locator('.salary-breakdown-track .salary-breakdown-seg')
  const segCount = await segments.count()
  expect(segCount).toBeGreaterThanOrEqual(3)

  // Each visible segment is represented in the legend.
  const chips = breakdown.locator('.salary-breakdown-chip')
  await expect(chips).toHaveCount(segCount)

  // The necessary segment is present and styled distinctly.
  await expect(breakdown.locator('[data-chip-id="necessary"]')).toBeVisible()
  await expect(breakdown.locator('[data-chip-id="discretionary"]')).toBeVisible()
})

test('changing a product contribution updates the breakdown segment and chip', async ({ page }) => {
  await page.goto('/')

  const stocksChip = page.locator('.salary-breakdown [data-chip-id="stocks"]')
  await expect(stocksChip).toBeVisible()
  const stocksSeg = page.locator('.salary-breakdown [data-segment-id="stocks"]')
  const beforeAmount = (
    await stocksChip.locator('.salary-breakdown-chip-amount').textContent()
  )?.trim()
  const beforeBasis = await stocksSeg.evaluate((el) => (el as HTMLElement).style.flexBasis)

  // Bump the first product input ("Stocks" is the first row in CZ defaults).
  const firstMonthly = page.getByLabel(/monthly contribution$/i).first()
  await firstMonthly.fill('9000')
  await firstMonthly.blur()

  await expect
    .poll(async () =>
      (await stocksChip.locator('.salary-breakdown-chip-amount').textContent())?.trim(),
    )
    .not.toBe(beforeAmount)
  await expect
    .poll(async () => await stocksSeg.evaluate((el) => (el as HTMLElement).style.flexBasis))
    .not.toBe(beforeBasis)
})

test('dragging necessary expenses updates the necessary and discretionary segments', async ({
  page,
}) => {
  await page.goto('/')

  const necSeg = page.locator('.salary-breakdown [data-segment-id="necessary"]')
  const discSeg = page.locator('.salary-breakdown [data-segment-id="discretionary"]')
  await expect(necSeg).toBeVisible()
  await expect(discSeg).toBeVisible()

  const necBefore = await necSeg.evaluate((el) => (el as HTMLElement).style.flexBasis)
  const discBefore = await discSeg.evaluate((el) => (el as HTMLElement).style.flexBasis)

  // Slider has aria-label "Necessary monthly expenses".
  const necSlider = page.getByLabel('Necessary monthly expenses')
  await necSlider.evaluate((el) => {
    const input = el as HTMLInputElement
    input.value = '5000'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })

  await expect
    .poll(async () => await necSeg.evaluate((el) => (el as HTMLElement).style.flexBasis))
    .not.toBe(necBefore)
  await expect
    .poll(async () => await discSeg.evaluate((el) => (el as HTMLElement).style.flexBasis))
    .not.toBe(discBefore)
})

async function expectBarInside(page: Page, ancestor: string) {
  const box = await page.locator('.salary-breakdown-track').evaluate((el, selector) => {
    const bar = el.getBoundingClientRect()
    const card = el.closest(selector)!.getBoundingClientRect()
    return {
      barLeft: bar.left,
      barRight: bar.right,
      cardLeft: card.left,
      cardRight: card.right,
    }
  }, ancestor)
  expect(box.barLeft).toBeGreaterThanOrEqual(box.cardLeft - 1)
  expect(box.barRight).toBeLessThanOrEqual(box.cardRight + 1)
}

test('salary breakdown bar stays inside its card and the hint uses the UI font', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator('.salary-breakdown-track')).toBeVisible()
  await expectBarInside(page, '.sec')

  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Input' })
    .click()
  await expect(page.locator('.salary-breakdown-track')).toBeVisible()
  await expectBarInside(page, '.input-card')

  const hint = page.locator('.sec-note')
  await expect(hint).toHaveText(/drag sliders/i)
  const fontFamily = await hint.evaluate((el) => getComputedStyle(el).fontFamily)
  expect(fontFamily).toContain('Inter')
  expect(fontFamily).not.toMatch(/cursive|caveat|chancery|segoe print/i)
})
