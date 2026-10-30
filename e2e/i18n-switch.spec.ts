import { expect, test } from './coverage-fixture'

// Phase 0 of docs/plans/i18n-uk.md: the EN/УКР switcher is global, persisted,
// and flips <html lang>, the document title, and the main tab labels.
test('switches UI language to Ukrainian and back, persisting across reloads', async ({ page }) => {
  await page.goto('/')
  const switcher = page.getByRole('group', { name: 'Language' })
  const nav = page.getByRole('navigation', { name: 'Main views' })

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(switcher.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true')

  await switcher.getByRole('button', { name: 'УКР' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await expect(nav.getByRole('button', { name: 'Огляд' })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Часті питання' })).toBeVisible()
  await expect(page).toHaveTitle('Огляд · Пенсійний калькулятор')

  // Language is global: switching country keeps it.
  await page.locator('.topbar .country-picker select').selectOption('ua')
  await expect(nav.getByRole('button', { name: 'Огляд' })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  const ukSwitcher = page.getByRole('group', { name: 'Мова' })
  await expect(ukSwitcher.getByRole('button', { name: 'УКР' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(nav.getByRole('button', { name: 'Вхідні дані' })).toBeVisible()

  await ukSwitcher.getByRole('button', { name: 'EN' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(nav.getByRole('button', { name: 'Dashboard' })).toBeVisible()
  await expect(page).toHaveTitle('Dashboard · Pension Calculator')
})

test('mobile menu exposes the language switcher', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  const menu = page.getByRole('dialog', { name: 'App menu' })
  await menu.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'УКР' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await expect(page).toHaveTitle('Пенсійний калькулятор')
  await expect(
    menu.getByRole('group', { name: 'Мова' }).getByRole('button', { name: 'УКР' }),
  ).toHaveAttribute('aria-pressed', 'true')
})
