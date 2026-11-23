import { expect, test } from './coverage-fixture'

// The tornado's inflation-σ row is fed by two Monte Carlo runs computed on the Visuals
// Web Worker (src/lib/mcWorker.ts → inflationVol), not on the main thread. The row only
// appears once the worker posts its bundle back, so the auto-retrying `toBeVisible()` here
// also asserts the worker round-trip lands; deltas are read after the row resolves.
async function openVisualsTornado(page: import('@playwright/test').Page) {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const moneyMode = page.getByRole('group', { name: 'Money display mode' })
  const today = moneyMode.getByRole('button', { name: /Today's/ })
  if ((await today.getAttribute('aria-pressed')) !== 'true') {
    await today.click()
    await expect(today).toHaveAttribute('aria-pressed', 'true')
  }
}

function assertNonZeroDelta(text: string) {
  const trimmed = text.trim()
  expect(trimmed.length).toBeGreaterThan(0)
  expect(trimmed).not.toMatch(/^[+−-]0(\s|$|k|M)/)
  expect(trimmed).not.toBe('+0')
  expect(trimmed).not.toBe('−0')
}

test('tornado inflation σ row shows non-zero MC p5 deltas at retirement (CZ)', async ({ page }) => {
  await openVisualsTornado(page)

  const row = page
    .locator('table caption', { hasText: 'Sensitivity tornado' })
    .locator('..')
    .locator('tr', {
      has: page.locator('th', { hasText: /Inflation swings \(off \/ ×2\)/ }),
    })
  await expect(row).toBeVisible()

  const lowCell = row.locator('td').nth(0)
  const highCell = row.locator('td').nth(1)
  assertNonZeroDelta(await lowCell.innerText())
  assertNonZeroDelta(await highCell.innerText())
})

async function expectInflationSigmaTornadoSigns(
  page: import('@playwright/test').Page,
  countryId: string,
) {
  await page.getByLabel('Country', { exact: true }).selectOption(countryId)

  const row = page
    .locator('table caption', { hasText: 'Sensitivity tornado' })
    .locator('..')
    .locator('tr', {
      has: page.locator('th', { hasText: /Inflation swings \(off \/ ×2\)/ }),
    })
  await expect(row).toBeVisible()

  const dLo = (await row.locator('td').nth(0).innerText()).trim()
  const dHi = (await row.locator('td').nth(1).innerText()).trim()
  assertNonZeroDelta(dLo)
  assertNonZeroDelta(dHi)
  expect(dLo.startsWith('−') || dLo.startsWith('-')).toBe(true)
  expect(dHi.startsWith('+')).toBe(true)
}

test('tornado inflation σ row: σ=0 upside and ×2σ downside (US)', async ({ page }) => {
  await openVisualsTornado(page)
  await expectInflationSigmaTornadoSigns(page, 'us')
})

test('tornado inflation σ row: σ=0 upside and ×2σ downside (ES)', async ({ page }) => {
  await openVisualsTornado(page)
  await expectInflationSigmaTornadoSigns(page, 'es')
})

test('tornado inflation σ row shows non-zero MC p5 deltas at retirement (UA)', async ({ page }) => {
  await openVisualsTornado(page)
  await page.getByLabel('Country', { exact: true }).selectOption('ua')

  const row = page
    .locator('table caption', { hasText: 'Sensitivity tornado' })
    .locator('..')
    .locator('tr', {
      has: page.locator('th', { hasText: /Inflation swings \(off \/ ×2\)/ }),
    })
  await expect(row).toBeVisible()

  const lowCell = row.locator('td').nth(0)
  const highCell = row.locator('td').nth(1)
  assertNonZeroDelta(await lowCell.innerText())
  assertNonZeroDelta(await highCell.innerText())
})
