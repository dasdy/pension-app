import { expect, test } from './coverage-fixture'

/**
 * T3.5 — NL Box 3 is an annual wealth tax on an assumed return that the engine
 * has no channel for, so it approximates the lifetime drag as a flat withdrawal
 * tax; the proposed 2027 *werkelijk rendement* reform is not reflected. That
 * caveat lived only in product (i) popovers — it must also be a bullet on the
 * Assumptions tab (driven by `CountryProfile.taxModelNote`), and it must be
 * specific to NL (countries without the field show no such bullet).
 */
test('Assumptions tab surfaces the NL Box 3 model caveat only for NL', async ({ page }) => {
  await page.goto('/')

  const openAssumptions = async () => {
    await page
      .getByRole('navigation', { name: 'Main views' })
      .getByRole('button', { name: 'Assumptions' })
      .click()
    // Assumptions is React.lazy — wait for the bottom-most section to lay out.
    await expect(page.getByRole('heading', { name: 'General limitations' })).toBeVisible()
  }

  // Default country (CZ) has no taxModelNote, so the Box 3 bullet is absent.
  await openAssumptions()
  await expect(page.locator('li', { hasText: 'annual wealth tax' })).toHaveCount(0)

  // Switch to the Netherlands.
  await page.getByLabel('Country', { exact: true }).selectOption('nl')
  await openAssumptions()

  const box3 = page.locator('li', { hasText: 'annual wealth tax' })
  await expect(box3).toBeVisible()
  // It names the assumed-return mechanism, the flat-withdrawal-tax stand-in, and
  // the un-modelled 2027 reform.
  await expect(box3.locator('button.glossary-link', { hasText: 'Box 3' })).toBeVisible()
  await expect(box3).toContainText('flat withdrawal tax')
  await expect(box3).toContainText('not')
  await expect(
    box3.locator('button.glossary-link', { hasText: 'werkelijk rendement' }),
  ).toBeVisible()
})
