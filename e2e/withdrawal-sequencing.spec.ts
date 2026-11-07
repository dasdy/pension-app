import { expect, test } from './coverage-fixture'

test('Inputs §5 exposes withdrawal sequencing radios and changing the strategy persists across tabs', async ({
  page,
}) => {
  await page.goto('/')

  const portfolioLabel = page.getByRole('term').filter({ hasText: 'Portfolio at retirement' })
  await expect(portfolioLabel).toBeVisible()
  const portfolioValue = portfolioLabel.locator('xpath=following-sibling::dd[1]')
  const baselinePortfolio = (await portfolioValue.textContent())?.trim() ?? ''

  const inputs = page.getByRole('form', { name: 'Your inputs' })
  await inputs.locator('summary').filter({ hasText: '5. Assumptions' }).click()

  const lowestTaxFirst = page.getByRole('radio', { name: /Lowest-tax bucket first/i })
  const taxableFirst = page.getByRole('radio', { name: /Taxable → tax-deferred → tax-free/i })
  const proRata = page.getByRole('radio', { name: /Pro-rata/i })
  await expect(lowestTaxFirst).toBeVisible()
  await expect(taxableFirst).toBeVisible()
  await expect(proRata).toBeVisible()
  await expect(taxableFirst).toBeChecked()

  await proRata.check()
  await expect(proRata).toBeChecked()

  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Dashboard' })
    .click()
  await expect(portfolioLabel).toBeVisible()
  await expect
    .poll(async () => (await portfolioValue.textContent())?.trim())
    .toBe(baselinePortfolio)
  await inputs.locator('summary').filter({ hasText: '5. Assumptions' }).click()
  await expect(proRata).toBeChecked()
})

test('negligible contributions show a zero pot, not a false depletion warning', async ({
  page,
}) => {
  await page.goto('/')

  // Zero out all monthly contributions. The default CZ profile starts with 5 product rows;
  // they all expose number inputs labeled "monthly". We target by aria-label set on the
  // Compare-card inputs.
  const monthlyInputs = page.getByLabel(/monthly contribution/i)
  const count = await monthlyInputs.count()
  for (let i = 0; i < count; i++) {
    await monthlyInputs.nth(i).fill('0')
    await monthlyInputs.nth(i).blur()
  }

  // With no contributions and no starting balance the pot at retirement is zero, the planned
  // draw is zero, and there is nothing to deplete — so the depletion alert must NOT fire.
  // (The positive case, a fixed-rate overshoot that DOES trip the alert, is covered in
  // withdrawal-sizing.spec.ts.) This locks in that an empty plan reads as zero, not a warning.
  const portfolioLabel = page.getByRole('term').filter({ hasText: 'Portfolio at retirement' })
  const portfolioValue = portfolioLabel.locator('xpath=following-sibling::dd[1]')
  await expect
    .poll(async () => Number((await portfolioValue.textContent())?.replace(/[^\d-]/g, '') ?? ''))
    .toBe(0)
  await expect(
    page.getByRole('alert').filter({ hasText: /portfolio runs out at age/i }),
  ).toHaveCount(0)
})

test('Visuals renders the per-year draw-source chart', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const chart = page.locator('[aria-label="Draw source by year"]')
  await chart.scrollIntoViewIfNeeded()
  await expect(chart.locator('svg')).toBeVisible()
})
