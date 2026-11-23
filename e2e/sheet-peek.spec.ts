import { expect, test } from './coverage-fixture'

// Handoff 12 § Mobile: the peek sheet is one row (chips + "Expand ↑"), so it no longer takes
// ~17% of a 390×844 screen; the title and hint appear once it opens.

test.use({ viewport: { width: 390, height: 844 } })

test('the peek sheet is a single row of chips beside the expand button', async ({ page }) => {
  await page.goto('/')
  const shell = page.locator('.m-shell')
  await expect(shell).toHaveAttribute('data-detent', 'peek')

  const sheet = page.locator('.m-sheet')
  const visible = await sheet.evaluate((el) => window.innerHeight - el.getBoundingClientRect().top)
  expect(visible).toBeLessThanOrEqual(844 * 0.1)

  const button = page.locator('.m-sheet-adjust')
  await expect(button).toBeVisible()
  await expect(page.locator('.m-sheet-peek-title')).toBeHidden()
  // At least two chips fit beside the button, fully inside the viewport.
  const fullyShown = await page.locator('.m-sheet-chip').evaluateAll((chips) => {
    const strip = chips[0].parentElement!.getBoundingClientRect()
    return chips.filter((c) => {
      const r = c.getBoundingClientRect()
      return (
        r.left >= strip.left - 1 && r.right <= strip.right + 1 && r.bottom <= window.innerHeight
      )
    }).length
  })
  expect(fullyShown).toBeGreaterThanOrEqual(2)
  // Chips and button share one row.
  const [chipBox, buttonBox] = [
    await page.locator('.m-sheet-chips').boundingBox(),
    await button.boundingBox(),
  ]
  expect(
    Math.abs(chipBox!.y + chipBox!.height / 2 - (buttonBox!.y + buttonBox!.height / 2)),
  ).toBeLessThan(6)

  // Opening the sheet brings the title back.
  await button.click()
  await expect(shell).toHaveAttribute('data-detent', 'half')
  await expect(page.locator('.m-sheet-peek-title')).toBeVisible()
})

test('the canvas end is not hidden behind the peek sheet', async ({ page }) => {
  await page.goto('/')
  const canvas = page.locator('.m-canvas')
  await canvas.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }))
  const lastCard = page.locator('.m-canvas-inner > *').last()
  const sheetTop = await page.locator('.m-sheet').evaluate((el) => el.getBoundingClientRect().top)
  const box = await lastCard.boundingBox()
  expect(box!.y + box!.height).toBeLessThanOrEqual(sheetTop)
})
