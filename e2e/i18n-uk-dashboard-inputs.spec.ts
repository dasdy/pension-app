import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'
import { attachJsErrorCollector } from './js-error-collector'

// Phase 2 of docs/plans/i18n-uk.md: in UK mode the chrome, Inputs and Dashboard
// (incl. its readouts) render Ukrainian. Product names, info popovers and
// country-profile notes stay English until Phases 4–5, so instead of "no Latin
// text at all" these specs assert Ukrainian anchors, the absence of the former
// English copy, and no raw catalog keys / unexpanded interpolation.

const RAW_KEY = /\b(common|inputs|dashboard|charts|info|glossary|countries|assumptions|faq):[a-z]/

async function switchToUk(page: Page) {
  await page.goto('/')
  await page
    .getByRole('group', { name: 'Language' })
    .first()
    .getByRole('button', { name: 'УКР' })
    .click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
}

async function expectNoRawKeys(scope: Locator) {
  const text = await scope.innerText()
  expect(text).not.toContain('{{')
  expect(text).not.toMatch(RAW_KEY)
}

test('Dashboard renders in Ukrainian', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await switchToUk(page)

  const main = page.locator('#main-content')
  await expect(
    main.getByRole('heading', { name: 'Ваш прогнозований пенсійний дохід' }),
  ).toBeVisible()
  await expect(main.getByText('Років до фінансової незалежності')).toBeVisible()
  await expect(main.getByRole('heading', { name: 'Досягніть своєї цілі' })).toBeVisible()
  await expect(main.getByRole('heading', { name: 'Порівняння продуктів' })).toBeVisible()
  await expect(main.getByRole('heading', { name: 'Прогноз за роками' })).toBeVisible()
  await expect(main.getByRole('columnheader', { name: 'Стратегія' })).toBeVisible()
  await expect(main.locator('.pill', { hasText: 'накопичення' }).first()).toBeVisible()
  // The Monte Carlo headline lands asynchronously.
  await expect(main.getByText(/^Успіх плану \d+%$/)).toBeVisible({ timeout: 30_000 })

  for (const english of [
    'Your projected retirement income',
    'Reach your target',
    'Year-by-year snapshot',
    'Compare products',
    'Plan success',
    'Lifetime withdrawal tax',
    'accumulating',
  ]) {
    await expect(main.getByText(english)).toHaveCount(0)
  }

  const sidebar = page.getByRole('complementary', { name: 'Вхідні дані калькулятора' })
  await expect(sidebar.getByRole('heading', { name: 'Ваші дані' })).toBeVisible()
  await expect(sidebar.locator('.sec-title', { hasText: '1. Про вас' })).toBeVisible()

  await expectNoRawKeys(page.locator('body'))
  await expect(page.locator('.skip-link')).toHaveText('Перейти до основного вмісту')
  expect(errors).toEqual([])
})

test('Inputs tab and reset dialog render in Ukrainian', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await switchToUk(page)
  await page
    .getByRole('navigation', { name: 'Основні розділи' })
    .getByRole('button', { name: 'Вхідні дані' })
    .click()

  const main = page.locator('#main-content')
  await expect(main.getByRole('heading', { name: '2. Норма інвестування' })).toBeVisible()
  await expect(main.getByRole('heading', { name: '3. Щомісячні внески' })).toBeVisible()
  await expect(main.getByRole('heading', { name: '5. Припущення' })).toBeVisible()
  await expect(main.getByRole('radiogroup', { name: 'Порядок зняття' })).toBeVisible()
  await expect(main.getByRole('slider', { name: 'Необхідні щомісячні витрати' })).toBeVisible()
  for (const english of ['Monthly contributions', 'Withdrawal sequencing', 'Net salary']) {
    await expect(main.getByText(english)).toHaveCount(0)
  }
  await expectNoRawKeys(main)

  await page.getByRole('button', { name: 'Скинути' }).click()
  const dialog = page.getByRole('dialog', { name: 'Скинути всі вхідні дані?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Скасувати' }).click()
  await expect(dialog).toBeHidden()
  expect(errors).toEqual([])
})

test('mobile chrome renders in Ukrainian', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page
    .getByRole('dialog', { name: 'App menu' })
    .getByRole('group', { name: 'Language' })
    .getByRole('button', { name: 'УКР' })
    .click()
  await page.keyboard.press('Escape')

  await expect(page.getByRole('region', { name: 'Прогнозований пенсійний дохід' })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Розділи' })
  await expect(nav.getByRole('button', { name: 'Чи вистачить?' })).toBeVisible()
  await expect(page.locator('.m-section-label', { hasText: 'Рік за роком' })).toBeAttached()

  const shell = page.locator('.m-shell')
  await page.getByRole('button', { name: 'Розгорнути ↑' }).click()
  await expect(shell).toHaveAttribute('data-detent', 'half')
  await expect(page.getByRole('complementary', { name: 'Вхідні дані вашого плану' })).toContainText(
    'Ваш план',
  )

  // The open sheet's scrim covers the app bar; collapse it before opening the menu.
  await page.getByRole('button', { name: 'Згорнути панель із деталями' }).click()
  await expect(shell).toHaveAttribute('data-detent', 'peek')
  await expect(page.getByText('Not financial advice')).toHaveCount(0)

  await page.getByRole('button', { name: 'Відкрити меню' }).click()
  const menu = page.getByRole('dialog', { name: 'Меню застосунку' })
  await menu.getByRole('button', { name: 'Припущення →' }).click()
  await expect(page.getByRole('button', { name: 'Назад до огляду' })).toBeVisible()
  expect(errors).toEqual([])
})
