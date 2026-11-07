import { expect, test } from './coverage-fixture'

// Phase 0 of docs/plans/i18n-uk.md: the EN/УКР switcher is global, persisted,
// and flips <html lang>, the document title, and the main tab labels. Landmark
// aria-labels translate too (Phase 2), so lookups after a switch use Ukrainian names.
test('switches UI language to Ukrainian and back, persisting across reloads', async ({ page }) => {
  await page.goto('/')
  const switcher = page.getByRole('group', { name: 'Language' })
  const nav = page.getByRole('navigation', { name: 'Main views' })
  const ukNav = page.getByRole('navigation', { name: 'Основні розділи' })

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(switcher.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true')

  await switcher.getByRole('button', { name: 'УКР' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await expect(ukNav.getByRole('button', { name: 'Огляд' })).toBeVisible()
  await expect(ukNav.getByRole('button', { name: 'Часті запитання' })).toBeVisible()
  await expect(page).toHaveTitle('Огляд · Пенсійний калькулятор')

  // Language is global: switching country keeps it.
  await page.locator('.topbar .country-picker select').selectOption('ua')
  await expect(ukNav.getByRole('button', { name: 'Огляд' })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  const ukSwitcher = page.getByRole('group', { name: 'Мова' })
  await expect(ukSwitcher.getByRole('button', { name: 'УКР' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(ukNav.getByRole('button', { name: 'Вхідні дані' })).toBeVisible()

  await ukSwitcher.getByRole('button', { name: 'EN' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(nav.getByRole('button', { name: 'Dashboard' })).toBeVisible()
  await expect(page).toHaveTitle('Dashboard · Pension Calculator')
})

test('mobile menu exposes the language switcher', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page
    .getByRole('dialog', { name: 'App menu' })
    .getByRole('group', { name: 'Language' })
    .getByRole('button', { name: 'УКР' })
    .click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await expect(page).toHaveTitle('Пенсійний калькулятор')
  await expect(
    page
      .getByRole('dialog', { name: 'Меню застосунку' })
      .getByRole('group', { name: 'Мова' })
      .getByRole('button', { name: 'УКР' }),
  ).toHaveAttribute('aria-pressed', 'true')
})
