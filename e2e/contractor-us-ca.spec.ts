import { expect, test } from './coverage-fixture'

test.describe('US Schedule C contractor', () => {
  test('checkbox toggles a single-mode regime with the SE-tax breakdown', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Country', { exact: true }).selectOption('us')
    await page.getByLabel(/sole proprietor/i).check()

    // Single-mode → no dropdown.
    await expect(page.locator('.derived-contractor-select')).toHaveCount(0)

    const note = page.locator('.derived-breakdown')
    await expect(note).toContainText('SE tax')
    await expect(note).toContainText('federal 10–37%')
  })
})

test.describe('CA self-employed contractor', () => {
  test('checkbox toggles a single-mode regime with CPP both halves', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Country', { exact: true }).selectOption('ca')
    await page.getByLabel(/self-employed/i).check()

    await expect(page.locator('.derived-contractor-select')).toHaveCount(0)

    const note = page.locator('.derived-breakdown')
    await expect(note).toContainText(/CPP \(both halves\)/i)
    await expect(note).toContainText('11.9%')
  })
})
