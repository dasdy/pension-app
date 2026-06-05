import { expect, test } from './coverage-fixture'

// T2.8: the compound-wedge card on the Visuals tab carries a plain-language readout
// stating the growth share of the projected pot at retirement (data from
// compoundGrowthSplit, so it always matches the chart above). Unlike the MC cards
// this one needs no worker — it mounts from the deterministic projection.
test('Visuals compound-wedge card shows the contributions-vs-growth readout', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const card = page.locator('section', {
    hasText: 'How much of your retirement pot is just growth',
  })
  await card.scrollIntoViewIfNeeded()

  // The Growth NN% pill.
  await expect(card.getByText(/^Growth \d+%$/)).toBeVisible()
  // The framing sentence splits the pot into growth vs money you put in.
  await expect(card.getByText(/is compound growth and .* is money you put in/)).toBeVisible()
})
