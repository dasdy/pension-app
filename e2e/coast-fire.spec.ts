import { expect, test } from './coverage-fixture'

/**
 * T3.13 — the FI KPI block carries a Coast-FIRE line: would you still reach the
 * FI target by retirement if you stopped contributing today? Default CZ starts
 * with no existing balances, so it reads "not yet"; loading a large "Already
 * invested" pot (which coasts on growth alone) flips it to "reached".
 */
test('Coast-FIRE line flips to reached once existing savings can coast to target', async ({
  page,
}) => {
  await page.goto('/')

  const coast = page.locator('dd', { hasText: 'Coast-FIRE:' })
  await expect(coast).toBeVisible()
  // Defaults have zero starting balances — nothing to coast on.
  await expect(coast).toContainText('not yet')

  // A large existing pot reaches the FI target on growth alone.
  const firstInitial = page.getByLabel('Already invested').first()
  await firstInitial.fill('100000000')
  await firstInitial.blur()

  await expect(coast).toContainText('reached')

  // The (i) popover explains the concept.
  await coast.getByRole('button', { name: /info|coast/i }).click()
  await expect(page.getByText('Coast-FIRE asks a different question')).toBeVisible()
})
