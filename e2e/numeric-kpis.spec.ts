import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Strip currency symbol + locale grouping (cs-CZ uses non-breaking spaces) to a bare number.
// fmt.money renders with maximumFractionDigits: 0, so there are no decimals to lose.
function parseMoney(s: string | null): number {
  return Number((s ?? '').replace(/[^\d-]/g, ''))
}

// KPI value cell = the first <dd> following the <dt> whose text is the label.
function kpiValue(page: Page, label: string): Locator {
  return page.getByText(label, { exact: true }).locator('xpath=following-sibling::dd[1]')
}

async function setMoneyMode(page: Page, mode: "Today's" | 'Future') {
  const group = page.getByRole('group', { name: 'Money display mode' })
  const btn = group.getByRole('button', { name: new RegExp(mode) })
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'true')
}

test('dashboard KPI block: total = investments + state pension, shares sum to ~100%', async ({
  page,
}) => {
  await page.goto('/')

  const total = parseMoney(await kpiValue(page, 'Total / month').textContent())
  const fromInv = parseMoney(await kpiValue(page, 'From investments').textContent())
  const fromState = parseMoney(await kpiValue(page, 'From state pension').textContent())

  expect(total).toBeGreaterThan(0)
  // Independent rounding of each figure can differ from the rounded sum by at most 1 unit.
  expect(Math.abs(total - (fromInv + fromState))).toBeLessThanOrEqual(1)

  // The "% of total" sub-labels under each component should add up to ~100%.
  const invPct = parseMoney(
    await kpiValue(page, 'From investments')
      .locator('xpath=following-sibling::dd[1]')
      .textContent(),
  )
  const statePct = parseMoney(
    await kpiValue(page, 'From state pension')
      .locator('xpath=following-sibling::dd[1]')
      .textContent(),
  )
  expect(Math.abs(invPct + statePct - 100)).toBeLessThanOrEqual(1)
})

test('Today’s vs Future money: nominal total exceeds real total under positive inflation', async ({
  page,
}) => {
  await page.goto('/')

  await setMoneyMode(page, "Today's")
  await expect(page.getByText(/in today's Kč/)).toBeVisible()
  const realTotal = parseMoney(await kpiValue(page, 'Total / month').textContent())

  await setMoneyMode(page, 'Future')
  await expect(page.getByText(/first retirement year, future Kč/)).toBeVisible()
  const nominalTotal = parseMoney(await kpiValue(page, 'Total / month').textContent())

  // CZ default inflation is positive, so future-Kč income is strictly larger than today's-Kč.
  expect(nominalTotal).toBeGreaterThan(realTotal)
})

test('Year-by-year snapshot: real-mode annual draw is constant across all drawdown years', async ({
  page,
}) => {
  // Regression for the Phase A.3 bug where the snapshot deflated the first-year nominal draw by
  // each row's age, making real spending appear to shrink. Under the real-constant policy every
  // drawdown row must display the SAME annual draw.
  await page.goto('/')
  await setMoneyMode(page, "Today's")

  const rows = page.locator('table.snapshot-table tbody tr')
  const count = await rows.count()
  const draws: string[] = []
  for (let i = 0; i < count; i++) {
    const row = rows.nth(i)
    const phase = (await row.locator('.pill').textContent())?.trim()
    if (phase !== 'drawdown') continue
    const draw = (await row.locator('td').last().textContent())?.trim() ?? ''
    draws.push(draw)
  }

  expect(draws.length).toBeGreaterThanOrEqual(2) // multiple drawdown rows on screen
  expect(draws.every((d) => d !== '—' && d !== '')).toBe(true)
  expect(new Set(draws).size).toBe(1) // all identical → constant real draw
})

test('Visuals income waterfall: gross − tax = net and net + state = total', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  // The screen-reader figcaption table carries full-precision (fmt.money) values, unlike the
  // visible compact bars — so the arithmetic is exact to within unit rounding.
  const table = page
    .locator('figcaption')
    .filter({ hasText: 'Monthly retirement income waterfall' })
  await expect(table).toBeAttached()

  const cell = (label: string) => table.locator('tr', { hasText: label }).locator('td')
  const gross = parseMoney(await cell('Gross monthly draw').textContent())
  const tax = parseMoney(await cell('Income tax').textContent())
  const net = parseMoney(await cell('Net from portfolio').textContent())
  const state = parseMoney(await cell('State pension').textContent())
  const total = parseMoney(await cell('Total / month').textContent())

  expect(gross).toBeGreaterThan(0)
  expect(Math.abs(gross - tax - net)).toBeLessThanOrEqual(1)
  expect(Math.abs(net + state - total)).toBeLessThanOrEqual(1)
})

test('Visuals SWR readout: percentage is plausible and matches the SWR pill', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const sentence = page.getByText(/Highest fixed rate that survived 90% of simulated paths/i)
  await expect(sentence).toBeVisible()
  const text = (await sentence.textContent()) ?? ''
  // Digits follow the country locale (CZ → decimal comma), not the UI language.
  const m = /survived 90% of simulated paths:\s*(\d+,\d)\s?%/i.exec(text)
  expect(m).not.toBeNull()
  const swr = Number(m![1].replace(',', '.'))
  // The binary search is bounded to [0.5%, 15%]; CZ defaults land inside that range.
  expect(swr).toBeGreaterThanOrEqual(0.5)
  expect(swr).toBeLessThanOrEqual(15)

  // The compact "SWR x.x%" pill must report the same rate as the sentence.
  const pill = page.locator('.pill', { hasText: /^SWR \d/ })
  const pillPct = parseFloat(
    ((await pill.textContent()) ?? '').replace(/[^\d,]/g, '').replace(',', '.'),
  )
  expect(pillPct).toBeCloseTo(swr, 1)
})
