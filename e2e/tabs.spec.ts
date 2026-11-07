import { expect, test } from './coverage-fixture'

test('switches between Dashboard, Input, Visuals, Assumptions, and FAQ tabs', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main views' })

  await nav.getByRole('button', { name: 'Input' }).click()
  await expect(nav.getByRole('button', { name: 'Input' })).toHaveClass(/active/)
  const inputsForm = page.getByRole('form', { name: 'Your inputs' })
  await expect(inputsForm).toBeVisible()
  await expect(inputsForm.getByRole('heading', { name: '1. About you' })).toBeVisible()
  await expect(inputsForm.getByRole('heading', { name: '3. Monthly contributions' })).toBeVisible()

  await nav.getByRole('button', { name: 'Visuals' }).click()
  await expect(nav.getByRole('button', { name: 'Visuals' })).toHaveClass(/active/)
  // Dashboard-only KPI is gone; a Visuals heading is up.
  await expect(page.getByText('Your projected retirement income')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Charts for this plan.' })).toBeVisible()
  await expect(page.getByText('Different ways to look at the same plan')).toHaveCount(0)
  await expect(
    page.getByText('Each chart answers a different question about this plan.'),
  ).toHaveCount(0)

  await nav.getByRole('button', { name: 'Assumptions' }).click()
  await expect(nav.getByRole('button', { name: 'Assumptions' })).toHaveClass(/active/)

  await nav.getByRole('button', { name: 'FAQ' }).click()
  await expect(nav.getByRole('button', { name: 'FAQ' })).toHaveClass(/active/)
  await expect(page.getByRole('heading', { name: 'FAQ' })).toBeVisible()

  await nav.getByRole('button', { name: 'Dashboard' }).click()
  await expect(nav.getByRole('button', { name: 'Dashboard' })).toHaveClass(/active/)
  await expect(page.getByText('Your projected retirement income')).toBeVisible()
})
