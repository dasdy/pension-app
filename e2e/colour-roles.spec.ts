import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Colour roles (handoff 10): terracotta is the brand/action colour, `--risk` (crimson) is the
// only "worse/risk" red, sage is accumulation/better and slate (`--blue`) is the drawdown phase.
// Values mirror tokens.css.
const TERRACOTTA = 'rgb(200, 85, 61)'
const RISK = 'rgb(180, 52, 77)'
const SAGE = 'rgb(107, 142, 78)'
const SAGE_INK = 'rgb(74, 107, 53)'
const BLUE_INK = 'rgb(62, 90, 116)'
const HAIR_2 = 'rgb(216, 210, 198)'
const INK = 'rgb(31, 29, 26)'

async function openTab(page: Page, name: 'Input' | 'Visuals') {
  await page.getByRole('navigation', { name: 'Main views' }).getByRole('button', { name }).click()
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('native checkboxes take the brand colour, and the invest KPI is sage', async ({ page }) => {
    await page.goto('/')
    await openTab(page, 'Input')

    const checkbox = page.locator('input[type="checkbox"]').first()
    await expect(checkbox).toBeAttached()
    expect(await checkbox.evaluate((el) => getComputedStyle(el).accentColor)).toBe(TERRACOTTA)

    const investLabel = page.locator('.rate-kpi-invest .rate-kpi-label').first()
    await expect(investLabel).toBeVisible()
    expect(
      await investLabel.evaluate((el) => getComputedStyle(el, '::before').backgroundColor),
    ).toBe(SAGE)
    // Investing is the plan working, not a warning: the amount is sage ink, never red.
    const investValue = page.locator('.rate-kpi-invest .rate-kpi-value').first()
    expect(await investValue.evaluate((el) => getComputedStyle(el).color)).toBe(SAGE_INK)
  })

  test('Visuals: risk red only on worse bars; drawdown and the crisis box are neutral', async ({
    page,
  }) => {
    await page.goto('/')
    await openTab(page, 'Visuals')

    const negBar = page.locator('.tornado-fill[data-sign="neg"]').first()
    await negBar.scrollIntoViewIfNeeded()
    await expect(negBar).toBeVisible()
    expect(await negBar.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(RISK)

    const crisis = page.locator('.crisis-panel').first()
    await crisis.scrollIntoViewIfNeeded()
    const crisisStyle = await crisis.evaluate((el) => {
      const s = getComputedStyle(el)
      const title = getComputedStyle(el.querySelector('.crisis-title')!)
      return { border: s.borderTopColor, title: title.color }
    })
    expect(crisisStyle).toEqual({ border: HAIR_2, title: INK })

    const drawing = page.locator('svg text', { hasText: /Drawing down/ }).first()
    await expect(drawing).toBeAttached()
    expect(await drawing.evaluate((el) => getComputedStyle(el).fill)).toBe(BLUE_INK)
  })
})

test('glossary terms in the mono payroll ledger are sans ink with a terracotta hairline', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')

  const ledger = page.locator('.derived-breakdown').first()
  await expect(ledger).toBeVisible()
  const term = ledger.locator('.glossary-link').first()
  await expect(term).toBeVisible()

  const style = await term.evaluate((el) => {
    const s = getComputedStyle(el)
    return {
      font: s.fontFamily.toLowerCase(),
      color: s.color,
      line: s.textDecorationLine,
      lineStyle: s.textDecorationStyle,
      lineColor: s.textDecorationColor,
    }
  })
  expect(style.font).toMatch(/^"?inter/)
  expect(style.color).toBe(INK)
  expect(style).toMatchObject({ line: 'underline', lineStyle: 'solid', lineColor: TERRACOTTA })

  // The ledger itself (the figures) stays mono.
  expect(await ledger.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/JetBrains/)
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the roadmap drawdown leg is slate, not red', async ({ page }) => {
    await page.goto('/')
    const phase = page.locator('.m-roadmap-row[data-phase="draw"] .m-roadmap-leg-phase').first()
    await expect(phase).toBeVisible()
    expect(await phase.evaluate((el) => getComputedStyle(el).color)).toBe(BLUE_INK)
  })
})
