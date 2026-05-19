import { expect, test } from './coverage-fixture'

test('switches between Dashboard, Visuals, and Assumptions tabs', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main views' })

  await nav.getByRole('button', { name: 'Visuals' }).click()
  await expect(nav.getByRole('button', { name: 'Visuals' })).toHaveClass(/active/)
  // Dashboard-only KPI is gone; a Visuals heading is up.
  await expect(page.getByText('Your projected retirement income')).toHaveCount(0)

  await nav.getByRole('button', { name: 'Assumptions' }).click()
  await expect(nav.getByRole('button', { name: 'Assumptions' })).toHaveClass(/active/)

  await nav.getByRole('button', { name: 'Dashboard' }).click()
  await expect(nav.getByRole('button', { name: 'Dashboard' })).toHaveClass(/active/)
  await expect(page.getByText('Your projected retirement income')).toBeVisible()
})
