import { expect, test } from './coverage-fixture'

// The Reset button wipes all locally-saved inputs with no undo, so it must
// confirm first (T3.30). Verifies the dialog gates the destructive action and
// that Cancel / Confirm behave.
test('Reset is gated by a confirmation dialog', async ({ page }) => {
  await page.goto('/')

  const monthly = page.getByLabel(/monthly contribution$/i).first()
  const original = (await monthly.inputValue()).trim()
  const changed = '7777'
  expect(original).not.toBe(changed)

  await monthly.fill(changed)
  await monthly.blur()
  await expect(monthly).toHaveValue(changed)

  const topReset = page.getByRole('button', { name: 'Reset' })
  const dialog = page.getByRole('dialog', { name: 'Reset all inputs?' })

  // Opening the dialog must NOT reset anything yet.
  await topReset.click()
  await expect(dialog).toBeVisible()
  await expect(monthly).toHaveValue(changed)

  // Cancel leaves the changed value intact.
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await expect(monthly).toHaveValue(changed)

  // Confirm performs the reset, restoring the default.
  await topReset.click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Reset' }).click()
  await expect(dialog).toBeHidden()
  await expect(monthly).toHaveValue(original)
})

test('Escape cancels the reset confirmation', async ({ page }) => {
  await page.goto('/')

  const monthly = page.getByLabel(/monthly contribution$/i).first()
  await monthly.fill('5555')
  await monthly.blur()

  await page.getByRole('button', { name: 'Reset' }).click()
  const dialog = page.getByRole('dialog', { name: 'Reset all inputs?' })
  await expect(dialog).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(monthly).toHaveValue('5555')
})

// Handoff 07 § Navigation and state: after a confirmed reset, a toast offers Undo for NOTICE_MS.
test('Undo after Reset restores the previous inputs', async ({ page }) => {
  await page.goto('/')
  const monthly = page.getByLabel(/monthly contribution$/i).first()
  await monthly.fill('7777')
  await monthly.blur()

  await page.getByRole('button', { name: 'Reset' }).click()
  await page
    .getByRole('dialog', { name: 'Reset all inputs?' })
    .getByRole('button', { name: 'Reset' })
    .click()
  await expect(monthly).not.toHaveValue('7777')

  const toast = page.locator('output.undo-toast-region')
  await expect(toast).toContainText('Inputs reset to defaults.')
  await toast.getByRole('button', { name: 'Undo' }).click()
  await expect(monthly).toHaveValue('7777')
  await expect(toast.getByRole('button', { name: 'Undo' })).toHaveCount(0)
})

test('the Undo toast goes away on its own', async ({ page }) => {
  await page.clock.install()
  await page.goto('/')
  await page.getByRole('button', { name: 'Reset' }).click()
  await page
    .getByRole('dialog', { name: 'Reset all inputs?' })
    .getByRole('button', { name: 'Reset' })
    .click()
  const undo = page.locator('output.undo-toast-region').getByRole('button', { name: 'Undo' })
  await expect(undo).toBeVisible()
  await page.clock.runFor(6500)
  await expect(undo).toHaveCount(0)
})

test('mobile: Undo after Reset from the menu, clear of the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: /menu/i }).first().click()
  const menu = page.getByRole('dialog', { name: /menu/i })
  await menu.getByRole('button', { name: 'Reset' }).click()
  await page
    .getByRole('dialog', { name: 'Reset all inputs?' })
    .getByRole('button', { name: 'Reset' })
    .click()

  const undo = page.locator('output.undo-toast-region').getByRole('button', { name: 'Undo' })
  await expect(undo).toBeVisible()
  // The toast sits above the peeking sheet, not under it.
  const toastBox = await page.locator('.undo-toast').boundingBox()
  const sheetBox = await page.locator('.m-sheet').boundingBox()
  expect(toastBox!.y + toastBox!.height).toBeLessThanOrEqual(sheetBox!.y + 1)
  await undo.click()
  await expect(undo).toHaveCount(0)
})
