import { expect, test } from './coverage-fixture'

// T1.11: the Visuals "Will it actually be enough?" card carries a spending-coverage
// meter comparing the user's *own* modelled spend target (calc.spendTargetMonthly,
// driven by fiTargetMode) against projected retirement income — distinct from the
// generic living-standard bands beside it. Deterministic projection, no MC worker.
test('Visuals spending-coverage meter compares your spend target to projected income', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const card = page.getByRole('region', { name: 'Will it actually be enough?' })
  await card.scrollIntoViewIfNeeded()

  // The "% covered" pill and a verdict sentence (either covers-with-spare or falls-short).
  await expect(card.getByText(/^\d+% covered$/)).toBeVisible()
  await expect(card.getByText(/(to spare|short of)/)).toBeVisible()

  // The framing follows the money-mode toggle: future → escalated to retirement year.
  const group = page.getByRole('group', { name: 'Money display mode' })
  await group.getByRole('button', { name: /Future/ }).click()
  await expect(card.getByText(/escalated to that year/)).toBeVisible()
  await group.getByRole('button', { name: /Today's/ }).click()
  await expect(card.getByText(/today's money/)).toBeVisible()
})
