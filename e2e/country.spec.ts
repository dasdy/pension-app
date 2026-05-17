import { expect, test } from '@playwright/test'

test('switching country updates the brand subtitle', async ({ page }) => {
  await page.goto('/')

  const subtitle = page.locator('.brand-sub')
  await expect(subtitle).toContainText(/personal retirement projection/)
  const before = (await subtitle.textContent()) ?? ''

  const picker = page.getByLabel('Country')
  // Pick something that isn't the default (CZ). Option values are country ids.
  await picker.selectOption('nl')

  await expect(subtitle).not.toHaveText(before)
  await expect(subtitle).toContainText(/Netherlands/)
})
