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
    // A plain note, not role=alert: depletion is announced via the polite results live region.
    page.locator('.note-callout.is-warn').filter({ hasText: /portfolio runs out at age/i }),
  ).toBeVisible()

  // Headline honesty: once the pot depletes, the income KPI must not read as a
  // lasts-forever figure. Both the header subtitle and the Total/month sub-label
  // qualify it with the depletion age instead of "real-constant across retirement".
  const income = page.getByRole('main')
  await expect(
    income.getByText(/holds only until age \d+, then the state pension alone/i),
  ).toBeVisible()
  await expect(income.getByText(/after tax \+ state pension · until age \d+/)).toBeVisible()
})

test('Dashboard contrasts amortized vs fixed-rate draw side-by-side (T2.7)', async ({ page }) => {
  await page.goto('/') // Dashboard is the default view.

  // The sizing-comparison card shows one row per mode; the default (amortized) is flagged active
  // and the fixed-rate row is labelled with the user's own rate (4% default).
  await expect(page.getByRole('heading', { name: /take a fixed %/i })).toBeVisible()
  await expect(page.getByText('Amortized · active', { exact: true })).toBeVisible()
  await expect(page.getByText('Fixed 4%', { exact: true })).toBeVisible()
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
