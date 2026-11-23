import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'
import { attachJsErrorCollector } from './js-error-collector'

// Phase 3 of docs/plans/i18n-uk.md: in UK mode the Visuals tab and the mobile chart
// canvas render Ukrainian — card copy, readouts, ECharts legends/axes, SVG charts.
// Product names and country-profile text stay English until Phase 5, so
// these specs assert Ukrainian anchors, the absence of the former English copy, and no
// raw catalog keys / unexpanded interpolation.

const RAW_KEY = /\b(common|inputs|dashboard|charts|info|glossary|countries|assumptions|faq):[a-z]/

async function switchToUk(page: Page) {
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

test('Visuals tab renders in Ukrainian, incl. memoized ECharts after a live switch', async ({
  page,
}) => {
  const errors = attachJsErrorCollector(page)
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  // Render the charts in English first, then switch: memoized options must rebuild.
  const wedge = page.locator('[aria-label="Compound wedge"]')
  await wedge.scrollIntoViewIfNeeded()
  await expect(wedge.locator('svg')).toContainText('Contributions')
  await switchToUk(page)

  const main = page.locator('#main-content')
  await expect(main.getByRole('heading', { name: 'Графіки для цього плану.' })).toBeVisible()
  for (const heading of [
    'Накопичення, потім зняття',
    'Портфель протягом життя',
    'Змодельовані ринкові сценарії',
    'Чи справді цього вистачить?',
    'Звідки береться щомісячний дохід?',
    'Від зарплати до пенсійного доходу',
    'Який параметр найбільше змінює результат?',
  ]) {
    await expect(main.getByRole('heading', { name: heading })).toBeVisible()
  }

  const ukWedge = page.locator('[aria-label="Клин складних відсотків"]')
  await expect(ukWedge.locator('svg')).toContainText('Внески')
  await expect(ukWedge.locator('svg')).not.toContainText('Contributions')

  // Monte Carlo lands asynchronously; its legend keeps the percentile symbols.
  const fan = page.locator('[aria-label="Віялова діаграма Монте-Карло"]')
  await expect(fan.locator('svg')).toContainText('Медіана', { timeout: 30_000 })
  await expect(fan.locator('svg')).toContainText('P05–P95')
  await expect(main.getByRole('heading', { name: 'Що, як вдарить криза?' })).toBeVisible()
  await expect(main.getByRole('button', { name: /Криза ВИМК\./ })).toBeVisible()
  await expect(main.getByText(/^SWR /)).toBeVisible()

  await expect(main.getByText('Порівняти за:')).toBeVisible()
  // At the default 1280px viewport the Sankey card is narrower than SANKEY_MIN_W, so it shows the
  // stacked layout (sankey-labels.spec.ts covers the wide one in uk).
  await expect(main.getByText('ВИ ВКЛАДАЄТЕ')).toBeAttached()

  for (const english of [
    'Saving, then withdrawals',
    'Simulated market paths',
    'Which input changes the result most?',
    'From salary to retirement income',
    'Compare against:',
    'Crisis OFF',
    'Gross monthly draw',
    'Varied across paths',
    'simulated paths',
  ]) {
    await expect(main.getByText(english)).toHaveCount(0)
  }

  await expectNoRawKeys(page.locator('body'))
  expect(errors).toEqual([])
})

test('mobile chart canvas renders in Ukrainian', async ({ page }) => {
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

  const canvas = page.locator('.m-canvas')
  for (const heading of [
    'Коефіцієнт заміщення та витрати',
    'Щомісячний дохід',
    'Що ви вкладаєте',
    'Від зарплати до пенсійного доходу',
    'Накопичення, потім зняття',
    'Який параметр найбільше змінює результат?',
  ]) {
    await expect(canvas.getByRole('heading', { name: heading })).toBeAttached()
  }
  await expect(canvas.getByText('ВИ ВКЛАДАЄТЕ', { exact: true })).toBeAttached()
  await expect(canvas.getByText('← гірше', { exact: true })).toBeAttached()
  await expect(canvas.getByText('Сьогодні', { exact: true })).toBeAttached()

  for (const english of [
    'Replacement rate & spending',
    'Monthly income',
    'YOU PUT IN',
    '← worse',
    'Life expectancy',
  ]) {
    await expect(canvas.getByText(english)).toHaveCount(0)
  }

  await expectNoRawKeys(canvas)
  expect(errors).toEqual([])
})
