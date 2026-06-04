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
