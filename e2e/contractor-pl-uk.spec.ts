import { expect, test } from './coverage-fixture'

test.describe('PL JDG contractor regimes', () => {
  test('checkbox exposes all three modes; ryczałt health band tracks yearly revenue', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByLabel('Country', { exact: true }).selectOption('pl')
    await page.getByLabel(/working as JDG/i).check()

    const select = page.locator('.derived-contractor-select')
    const options = await select.locator('option').allTextContents()
    expect(options).toEqual([
      'JDG — ryczałt 12% (IT, auto-banded health)',
      'JDG — podatek liniowy (19% on profit)',
      'JDG — zasady ogólne (12% / 32% scale)',
    ])

    await select.selectOption({ label: 'JDG — ryczałt 12% (IT, auto-banded health)' })
    const note = page.locator('.derived-breakdown')
    const yearlyBtn = page.locator('.salary-row .salary-period-toggle .rt-btn', { hasText: '/yr' })
    await yearlyBtn.click()
    const input = page.locator('.salary-row input[type=number]')

    // 50 000 zł/yr → band 1.
    await input.fill('50000')
    await input.blur()
    await expect(note).toContainText('band 1')
    await expect(note).toContainText('376')

    // 150 000 zł/yr → band 2.
    await input.fill('150000')
    await input.blur()
    await expect(note).toContainText('band 2')
    await expect(note).toContainText('626')

    // 400 000 zł/yr → band 3.
    await input.fill('400000')
    await input.blur()
    await expect(note).toContainText('band 3')
    await expect(note).toContainText(/1\s*128/)
  })

  test('switching modes swaps the breakdown note', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Country', { exact: true }).selectOption('pl')
    await page.getByLabel(/working as JDG/i).check()
    const note = page.locator('.derived-breakdown')
    const select = page.locator('.derived-contractor-select')

    await select.selectOption({ label: 'JDG — podatek liniowy (19% on profit)' })
    await expect(note).toContainText('liniowy 19%')

    await select.selectOption({ label: 'JDG — zasady ogólne (12% / 32% scale)' })
    await expect(note).toContainText('scale 12% / 32%')
  })
})

test.describe('UK sole-trader contractor', () => {
  test('checkbox toggles a single-mode regime with no dropdown', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Country', { exact: true }).selectOption('uk')
    await page.getByLabel(/working as a sole trader/i).check()

    // Single-mode → InputsPanel only renders the selector when modes.length > 1.
    await expect(page.locator('.derived-contractor-select')).toHaveCount(0)

    const note = page.locator('.derived-breakdown')
    await expect(note).toContainText('Class 4 NI 6%/2%')
  })
})
