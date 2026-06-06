import { expect, test } from './coverage-fixture'

test('app boots with all five tabs and renders dashboard KPIs', async ({ page }) => {
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Main views' })
  await expect(nav.getByRole('button', { name: 'Dashboard' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Input' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Visuals' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Assumptions' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'FAQ' })).toBeVisible()

  // Dashboard is the default landing tab.
  await expect(page.getByText('Your projected retirement income')).toBeVisible()
  await expect(page.getByText('Total / month')).toBeVisible()
  await expect(page.getByRole('term').filter({ hasText: 'Portfolio at retirement' })).toBeVisible()
  await expect(page.getByText('Years until FI')).toBeVisible()

  // Inputs sidebar is mounted.
  await expect(page.getByText('Your inputs')).toBeVisible()
})
