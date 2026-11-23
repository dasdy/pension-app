import { expect, test } from './coverage-fixture'

test.use({ viewport: { width: 390, height: 844 } })

test('mobile live-sheet replaces the tab bar and exposes hero + sheet + menu', async ({ page }) => {
  await page.goto('/')

  // Mobile shell present, tab bar gone.
  await expect(page.locator('.m-shell')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main views' })).toHaveCount(0)

  // App bar: brand, real toggle, menu button.
  await expect(page.locator('.m-brand-title')).toHaveText('Pension Calculator')
  await expect(page.getByRole('group', { name: 'Money display mode' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()

  // Hero scoreboard.
  await expect(page.getByRole('region', { name: 'Projected retirement income' })).toBeVisible()

  // Some of the canvas cards are rendered.
  await expect(page.getByRole('heading', { name: 'Replacement rate & spending' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Monthly income' })).toBeVisible()
  await expect(
    page
      .getByRole('heading', { name: 'Year by year', level: 2 })
      .and(page.locator('.m-card-title')),
  ).toBeVisible()

  // Bottom sheet at peek detent.
  const shell = page.locator('.m-shell')
  await expect(shell).toHaveAttribute('data-detent', 'peek')
  // Peek is one row (chips + "Expand ↑"); the title and hint appear once the sheet opens.
  await expect(page.getByText('tap to adjust. Results update live')).toBeHidden()

  // Cycle the sheet to half; the button says "Expand" at both peek and half.
  await page.getByRole('button', { name: 'Expand ↑' }).click()
  await expect(shell).toHaveAttribute('data-detent', 'half')
  await expect(page.getByText('tap to adjust. Results update live')).toBeVisible()
  // Sheet body visible (an input section title from the InputsPanel)
  await expect(
    page.locator('.m-sheet-body .sec-title').filter({ hasText: '1. About you' }),
  ).toBeVisible()

  // Cycle again to full.
  await page.getByRole('button', { name: 'Expand ↑' }).click()
  await expect(shell).toHaveAttribute('data-detent', 'full')

  // Cycle once more back to peek (Collapse ↓).
  await page.getByRole('button', { name: 'Collapse ↓' }).click()
  await expect(shell).toHaveAttribute('data-detent', 'peek')
})

test('mobile menu sheet exposes country picker, reset, assumptions and FAQ', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Open menu' }).click()
  const menu = page.getByRole('dialog', { name: 'App menu' })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('combobox')).toBeVisible()
  await expect(menu.getByRole('button', { name: 'Reset' })).toBeVisible()

  // Open Assumptions sub-view.
  await menu.getByRole('button', { name: /Assumptions/ }).click()
  await expect(page.getByRole('dialog', { name: 'Assumptions' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to dashboard' }).click()
  await expect(page.locator('.m-shell')).toBeVisible()

  // Open FAQ sub-view.
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: /FAQ/ }).click()
  await expect(page.getByRole('dialog', { name: 'FAQ' })).toBeVisible()
})

test('mobile hero updates live when an input changes inside the sheet', async ({ page }) => {
  await page.goto('/')

  // Open the sheet.
  await page.getByRole('button', { name: 'Expand ↑' }).click()
  await expect(page.locator('.m-shell')).toHaveAttribute('data-detent', 'half')

  // Capture initial total.
  const heroTotal = page.locator('.m-hero-total').first()
  const before = (await heroTotal.textContent()) ?? ''

  // Change retirement age via the "About you" stepper (already open by default).
  const retireField = page
    .getByRole('group', { name: /Retirement age/ })
    .or(page.getByLabel(/Retirement age/, { exact: false }))
  // Fallback: increment by 5 via the spinbutton.
  const retireInput = page.getByRole('spinbutton', { name: /Retirement age/i }).first()
  if (await retireInput.count()) {
    await retireInput.fill('70')
    await retireInput.blur()
  } else if (await retireField.count()) {
    await retireField.first().click()
  }

  await expect(heroTotal).not.toHaveText(before)
})

test('desktop viewport still shows the existing tabbed layout (regression)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Main views' })).toBeVisible()
  await expect(page.locator('.m-shell')).toHaveCount(0)
})
