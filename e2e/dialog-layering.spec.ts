import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// The reset confirm is a native modal <dialog>: its card must sit in the middle of the viewport,
// not hug the left edge over the sidebar (12 § Surfaces and layering).
async function expectCentred(page: Page, card: Locator) {
  const box = await card.boundingBox()
  const vp = page.viewportSize()
  if (!box || !vp) throw new Error('no box')
  expect(Math.abs(box.x + box.width / 2 - vp.width / 2)).toBeLessThanOrEqual(2)
  expect(Math.abs(box.y + box.height / 2 - vp.height / 2)).toBeLessThanOrEqual(2)
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('reset confirm opens centred in the viewport', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Reset' }).click()
    const dialog = page.getByRole('dialog', { name: 'Reset all inputs?' })
    await expect(dialog).toBeVisible()
    await expectCentred(page, dialog.locator('.confirm-card'))
  })
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('reset confirm from the menu opens centred and fits the screen', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page
      .getByRole('dialog', { name: 'App menu' })
      .getByRole('button', { name: 'Reset' })
      .click()
    const dialog = page.getByRole('dialog', { name: 'Reset all inputs?' })
    await expect(dialog).toBeVisible()
    const card = dialog.locator('.confirm-card')
    await expectCentred(page, card)
    const box = await card.boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(16)
  })
})
