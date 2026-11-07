import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'
import { attachJsErrorCollector } from './js-error-collector'

// Phase 6 of docs/plans/i18n-uk.md: Assumptions + FAQ tabs fully Ukrainian in UK mode.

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

test('Assumptions tab renders in Ukrainian', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await switchToUk(page)
  await page
    .getByRole('navigation', { name: 'Основні розділи' })
    .getByRole('button', { name: 'Припущення' })
    .click()

  const main = page.locator('#main-content')
  await expect(main.getByRole('heading', { name: 'Припущення моделі' })).toBeVisible()
  await expect(main.getByRole('heading', { name: 'Податки' })).toBeVisible()
  await expect(main.getByText('змішана заміна')).toBeVisible()

  // Glossary button on the blended-tax bullet (bAV proper noun label stays).
  const blended = main.locator('li').filter({ hasText: 'змішана заміна' })
  await expect(blended.locator('[data-glossary-term="bav"]')).toHaveText('bAV')

  for (const english of [
    'Modelling assumptions',
    'Country-specific notes',
    'blended stand-in',
    'General limitations',
  ]) {
    await expect(main.getByText(english)).toHaveCount(0)
  }

  await expectNoRawKeys(main)
  expect(errors).toEqual([])
})

test('FAQ tab renders in Ukrainian', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await switchToUk(page)
  await page
    .getByRole('navigation', { name: 'Основні розділи' })
    .getByRole('button', { name: 'Часті запитання' })
    .click()

  const main = page.locator('#main-content')
  await expect(main.getByRole('heading', { name: 'Часті запитання' })).toBeVisible()
  await expect(
    main.getByRole('heading', { name: 'Чи надсилаються мої дані кудись?' }),
  ).toBeVisible()
  await expect(main.getByText('лишається у вашому браузері')).toBeVisible()
  await expect(main.getByRole('heading', { name: 'Рекомендовані джерела даних' })).toBeVisible()

  for (const english of [
    'Is my data sent anywhere?',
    'Recommended data sources',
    'Modelling assumptions',
  ]) {
    await expect(main.getByText(english)).toHaveCount(0)
  }

  await expectNoRawKeys(main)
  expect(errors).toEqual([])
})
