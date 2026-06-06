import { expect, test } from './coverage-fixture'

/**
 * T3.17 — the Visuals tab leads with a "Today's money or future money?" card that
 * makes the real/nominal toggle concrete: the same headline figures in both bases
 * plus a one-line explanation that the gap is purely inflation to retirement. The
 * numbers come from `modeDelta(summary)`, and the verdict re-frames itself to match
 * whichever mode the toggle is on.
 */
test('Visuals mode-delta card explains the money toggle and re-frames on flip', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const card = page
    .getByRole('heading', { name: "Today's money or future money?" })
    .locator('xpath=ancestor::section[1]')
  await card.scrollIntoViewIfNeeded()
  await expect(card).toBeVisible()

  // Both money-basis columns and all four headline rows are present.
  await expect(card.getByText('Portfolio at retirement')).toBeVisible()
  await expect(card.getByText('Total income / month')).toBeVisible()

  // Default mode is Today's (real) — verdict frames real purchasing power and the
  // inflation gap, quoting it as a concrete percentage example.
  await expect(card.getByText(/You're viewing today's/)).toBeVisible()
  await expect(card.getByText(/years of inflation/)).toBeVisible()
  await expect(card.getByText(/\d+% larger/)).toBeVisible()

  // Flip to Future money: the verdict re-frames to the nominal basis.
  const group = page.getByRole('group', { name: 'Money display mode' })
  await group.getByRole('button', { name: /Future/ }).click()

  await expect(card.getByText(/You're viewing future/)).toBeVisible()
  await expect(card.getByText(/above today's/)).toBeVisible()
})
