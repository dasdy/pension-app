import { expect, test } from './coverage-fixture'

test.use({ viewport: { width: 390, height: 844 } })

test('mobile surfaces the FI / Coast-FIRE card', async ({ page }) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'How soon could you stop working?' }) })
  await expect(card).toBeVisible()

  await expect(card.getByText('until financial independence')).toBeVisible()
  await expect(card.getByText(/Coast-FIRE:/)).toBeVisible()
})

test('mobile lets you compare and edit products with a best-value badge', async ({ page }) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Compare products', exact: true }) })
  await expect(card).toBeVisible()

  // At least one editable monthly contribution field, wired to the live store.
  const firstInput = card.locator('input[type="number"]').first()
  await expect(firstInput).toBeVisible()
  await firstInput.fill('999')
  await expect(firstInput).toHaveValue('999')

  // Exactly one product is flagged best-value-per-contribution.
  await expect(card.locator('.compare-card.best')).toHaveCount(1)
})

test('mobile shows the Monte-Carlo monthly-income readout', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: 'What monthly income might that pot deliver?' }),
  ).toBeVisible()
})

test('mobile warns when the portfolio depletes before life expectancy', async ({ page }) => {
  await page.goto('/')

  const alert = page
    .locator('.note-callout.is-warn') // plain note; announced via the results live region
    .filter({ hasText: /portfolio runs out at age/i })
  // The default plan does not run dry, so the warning starts absent.
  await expect(alert).toHaveCount(0)

  // Expand the inputs sheet to its full detent (hidden at peek, only partial at half),
  // then drive an aggressive fixed-rate draw that empties an ordinary plan well before
  // life expectancy. Cycle order is peek → half → full.
  const handle = page.getByRole('button', { name: 'Cycle sheet position' })
  await handle.click()
  await handle.click()
  const inputs = page.getByRole('form', { name: 'Your inputs' })
  await inputs.locator('summary').filter({ hasText: '5. Assumptions' }).click()
  await inputs.getByRole('radio', { name: /Fixed rate/i }).check()
  const rateInput = inputs.getByLabel('Withdrawal rate')
  await rateInput.fill('25')
  await rateInput.blur()

  await expect(alert).toBeVisible()
})
