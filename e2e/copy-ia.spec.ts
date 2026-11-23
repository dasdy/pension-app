import { expect, test } from './coverage-fixture'

// Handoff 07 § Copy and IA.

test('the Visuals methods list is collapsed behind a summary', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()

  const intro = page.locator('details.visuals-intro')
  await expect(intro).not.toHaveAttribute('open')
  await expect(intro.getByText("What you'll find below")).toBeHidden()

  await intro.getByText("What's on this page, and what the simulations vary").click()
  await expect(intro).toHaveAttribute('open')
  await expect(intro.getByText("What you'll find below")).toBeVisible()
  await expect(intro.getByText('What varies in simulations')).toBeVisible()
})

test('input sections use a drawn caret, not a text character, and it turns when open', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const section = page.locator('.inputs-panel details.sec').first()
  const caret = section.locator('summary .sec-caret')
  await expect(caret).toHaveText('')
  await expect(caret).toHaveAttribute('aria-hidden', 'true')

  const angle = () =>
    caret.evaluate((el) => {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
      return Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI)
    })
  const wasOpen = (await section.getAttribute('open')) !== null
  const before = await angle()
  await section.locator('summary').click()
  await expect(section).toHaveJSProperty('open', !wasOpen)
  // The turn is a (reduced-motion: near-instant) transition, so poll for its end state.
  await expect.poll(angle).toBe(before === 45 ? -45 : 45)
  expect([-45, 45]).toContain(before)
})
