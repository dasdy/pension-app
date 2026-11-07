import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'
import { attachJsErrorCollector } from './js-error-collector'

// Phase 5 of docs/plans/i18n-uk.md: in UK mode country names, payroll notes and
// product notes render Ukrainian. Proper nouns (DIP, ISA, 401(k), НПФ, …) stay.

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

async function openInputs(page: Page) {
  await page
    .getByRole('navigation', { name: 'Основні розділи' })
    .getByRole('button', { name: 'Вхідні дані' })
    .click()
}

test('country select shows Ukrainian names', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await switchToUk(page)

  const select = page.getByLabel('Країна', { exact: true })
  for (const name of [
    'Україна',
    'Чехія',
    'Польща',
    'Велика Британія',
    'Сполучені Штати',
    'Канада',
    'Німеччина',
    'Нідерланди',
    'Іспанія',
    'Португалія',
    'Хорватія',
  ]) {
    await expect(select.locator('option', { hasText: name })).toHaveCount(1)
  }
  await expect(select.locator('option', { hasText: 'Ukraine' })).toHaveCount(0)
  await expect(select.locator('option', { hasText: 'Czech Republic' })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Ukraine Inputs: payroll and product notes in Ukrainian', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await switchToUk(page)
  await page.getByLabel('Країна', { exact: true }).selectOption('ua')
  await openInputs(page)

  const main = page.locator('#main-content')
  const breakdown = main.locator('.derived-breakdown')
  await expect(breakdown).toContainText('сплачує роботодавець поверх брутто')
  await expect(breakdown).not.toContainText('is paid by employer on top of gross')
  await expect(breakdown.locator('[data-glossary-term="pit"]')).toHaveText('ПДФО')
  await expect(breakdown.locator('[data-glossary-term="esv"]')).toHaveText('ЄСВ')

  // Product names (НПФ/ОВДП stay as proper nouns; gloss in Ukrainian).
  await expect(main.getByText('Акції (іноземний брокер)')).toBeVisible()
  await expect(main.getByText('НПФ (приватна пенсія)')).toBeVisible()
  await expect(main.getByText('ОВДП (держ. облігації)')).toBeVisible()
  // Countries with contributionBenefits replace the static note with live benefit
  // lines — assert a Ukrainian product-info body instead.
  const npfInfo = main.getByRole('button', {
    name: /^Докладніше: Недержавний пенсійний фонд/,
  })
  await npfInfo.scrollIntoViewIfNeeded()
  await npfInfo.click()
  const pop = page.locator('.info-pop').filter({ hasText: 'Недержавний пенсійний фонд' })
  await expect(pop.locator('.info-pop-body')).toContainText('Добровільна приватна')
  await expect(pop.locator('.info-pop-body')).not.toContainText('Voluntary private pension')
  await expect(main.getByText('Stocks (foreign broker)')).toHaveCount(0)
  await expect(main.getByText('is paid by employer on top of gross')).toHaveCount(0)

  await expectNoRawKeys(main)
  expect(errors).toEqual([])
})

test('Czechia Inputs: payroll and product notes in Ukrainian', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await switchToUk(page)
  await page.getByLabel('Країна', { exact: true }).selectOption('cz')
  await openInputs(page)

  const main = page.locator('#main-content')
  const breakdown = main.locator('.derived-breakdown')
  await expect(breakdown).toContainText('знижка 2 570 Kč')
  await expect(breakdown).not.toContainText('2 570 Kč credit')
  await expect(breakdown).not.toContainText('income tax')

  // DIP proper noun stays; surrounding product copy is Ukrainian.
  await expect(main.getByText('DIP', { exact: true }).first()).toBeVisible()
  await expect(main.getByText('Акції (брокерський рахунок)')).toBeVisible()
  const dipInfo = main.getByRole('button', { name: /^Докладніше: DIP/ }).first()
  await dipInfo.scrollIntoViewIfNeeded()
  await dipInfo.click()
  const pop = page.locator('.info-pop').filter({ hasText: 'DIP' }).first()
  await expect(pop.locator('.info-pop-body')).toContainText('Довгостроковий інвестиційний')
  await expect(pop.locator('.info-pop-body')).not.toContainText('Long-Term Investment Product')
  await expect(main.getByText('Deductible up to 48 000 Kč/yr')).toHaveCount(0)

  await expectNoRawKeys(main)
  expect(errors).toEqual([])
})
