import { expect, test } from './coverage-fixture'

// Handoff 12 § Copy and consistency, and 07 § Copy and IA (mobile sheet button).

test('FAQ data sources: each note sits on its own line below its link', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation').getByRole('button', { name: 'FAQ' }).click()

  const items = page.locator('.assumptions-sources li').filter({
    has: page.locator('.assumptions-source-note'),
  })
  await expect(items.first()).toBeVisible()
  const count = await items.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    const link = await items.nth(i).locator('.assumptions-source-link').boundingBox()
    const note = await items.nth(i).locator('.assumptions-source-note').boundingBox()
    expect(link && note).toBeTruthy()
    // The note starts below the link's last line instead of continuing it.
    expect(note!.y).toBeGreaterThanOrEqual(link!.y + link!.height - 1)
  }
})

test('Monte Carlo legend calls the dashed line "Expected path"', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation').getByRole('button', { name: 'Visuals' }).click()
  const mc = page.locator('[aria-label="Monte Carlo fan chart"]')
  await mc.scrollIntoViewIfNeeded()
  await expect(mc.locator('svg text', { hasText: 'Expected path' })).toBeVisible()
  await expect(mc.locator('svg text', { hasText: 'Deterministic' })).toHaveCount(0)
})

test.describe('mobile sheet', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the sheet button says "Expand" until the sheet is full', async ({ page }) => {
    await page.goto('/')
    const shell = page.locator('.m-shell')
    const button = page.locator('.m-sheet-adjust')
    await expect(shell).toHaveAttribute('data-detent', 'peek')
    await expect(button).toHaveText('Expand ↑')
    await button.click()
    await expect(shell).toHaveAttribute('data-detent', 'half')
    await expect(button).toHaveText('Expand ↑')
    await button.click()
    await expect(shell).toHaveAttribute('data-detent', 'full')
    await expect(button).toHaveText('Collapse ↓')
  })
})
