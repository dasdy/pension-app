import { expect, test } from './coverage-fixture'

test.describe('Gross salary monthly/yearly toggle', () => {
  test('toggling /mo and /yr scales the value and updates the alt-unit hint', async ({ page }) => {
    await page.goto('/')

    const row = page.locator('.salary-row')
    const input = row.locator('input[type=number]')
    const hint = row.locator('.in-hint')
    const monthlyBtn = row.locator('.salary-period-toggle .rt-btn', { hasText: '/mo' })
    const yearlyBtn = row.locator('.salary-period-toggle .rt-btn', { hasText: '/yr' })

    // Default: monthly view shows the CZ default 52 000 Kč/mo with the yearly hint underneath.
    await expect(monthlyBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(input).toHaveValue('52000')
    await expect(hint).toContainText('yearly')
    await expect(hint).toContainText('624')

    // Flip to yearly: input value becomes 12× monthly; hint flips to the monthly figure.
    await yearlyBtn.click()
    await expect(yearlyBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(input).toHaveValue('624000')
    await expect(hint).toContainText('monthly')
    await expect(hint).toContainText('52')

    // Editing the yearly value updates the stored monthly figure (divide by 12).
    await input.fill('720000')
    await input.blur()
    await monthlyBtn.click()
    await expect(input).toHaveValue('60000')
  })
})

test.describe('CZ paušál auto-banding', () => {
  test('contractor dropdown shows just paušál (auto) and income-tax', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel(/working as OSVČ/i).check()
    const select = page.locator('.derived-contractor-select')
    const options = await select.locator('option').allTextContents()
    expect(options).toEqual([
      'OSVČ — paušální daň (auto-banded by yearly revenue)',
      'OSVČ — income tax (15% / 23% above 1.7M/yr)',
    ])
  })

  test('breakdown note reflects the active band as yearly revenue crosses thresholds', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByLabel(/working as OSVČ/i).check()
    await page
      .locator('.derived-contractor-select')
      .selectOption({ label: 'OSVČ — paušální daň (auto-banded by yearly revenue)' })

    const note = page.locator('.derived-breakdown')
    const yearlyBtn = page.locator('.salary-row .salary-period-toggle .rt-btn', { hasText: '/yr' })
    await yearlyBtn.click()
    const input = page.locator('.salary-row input[type=number]')

    // 624 000 Kč/yr (default) → band 1.
    await expect(note).toContainText('band 1')
    await expect(note).toContainText('8 716')

    // 1.2M Kč/yr → band 2.
    await input.fill('1200000')
    await input.blur()
    await expect(note).toContainText('band 2')
    await expect(note).toContainText('16 745')

    // 1.8M Kč/yr → band 3.
    await input.fill('1800000')
    await input.blur()
    await expect(note).toContainText('band 3')
    await expect(note).toContainText('27 139')

    // 2.4M Kč/yr → exceeds the paušál cap, falls back to income-tax math + warning.
    await input.fill('2400000')
    await input.blur()
    await expect(note).toContainText('⚠')
    await expect(note).toContainText('paušál not available')
    await expect(note).toContainText('income tax')
  })
})
