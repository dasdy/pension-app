import { expect, test } from './coverage-fixture'

test('Inputs §5 exposes withdrawal-sizing modes; fixed-rate reveals a rate input and persists', async ({
  page,
}) => {
  await page.goto('/')

  const inputs = page.getByRole('form', { name: 'Your inputs' })
  await inputs.locator('summary').filter({ hasText: '5. Assumptions' }).click()

  const amortise = page.getByRole('radio', { name: /Amortise to life expectancy/i })
  const fixedRate = page.getByRole('radio', { name: /Fixed rate/i })
  await expect(amortise).toBeVisible()
  await expect(fixedRate).toBeVisible()
  // Default keeps the existing PMT behaviour.
  await expect(amortise).toBeChecked()

  // The rate field only appears in fixed-rate mode.
  await expect(page.getByLabel('Withdrawal rate')).toHaveCount(0)
  await fixedRate.check()
  await expect(fixedRate).toBeChecked()
  const rateInput = page.getByLabel('Withdrawal rate')
  await expect(rateInput).toBeVisible()
  await expect(rateInput).toHaveValue('4')

  // Selection survives a tab round-trip.
  const nav = page.getByRole('navigation', { name: 'Main views' })
  await nav.getByRole('button', { name: 'Visuals' }).click()
  await nav.getByRole('button', { name: 'Dashboard' }).click()
  await inputs.locator('summary').filter({ hasText: '5. Assumptions' }).click()
  await expect(page.getByRole('radio', { name: /Fixed rate/i })).toBeChecked()
})

test('an aggressive fixed withdrawal rate drives the Dashboard depletion warning', async ({
  page,
}) => {
  await page.goto('/')

  const inputs = page.getByRole('form', { name: 'Your inputs' })
  await inputs.locator('summary').filter({ hasText: '5. Assumptions' }).click()
  await page.getByRole('radio', { name: /Fixed rate/i }).check()

  const rateInput = page.getByLabel('Withdrawal rate')
  await rateInput.fill('25')
  await rateInput.blur()

  // 25% of the pot per year, held real, empties an ordinary plan well before life expectancy —
  // the engine-mode draw feeds the Dashboard depletion alert.
  await expect(
    page.getByRole('alert').filter({ hasText: /portfolio depletes at age/i }),
  ).toBeVisible()
})

test('Visuals Monte Carlo card surfaces the highest fixed withdrawal rate', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  await expect(
    page.getByText(/Highest fixed rate that survived 90% of simulated paths/i),
  ).toBeVisible()
})
