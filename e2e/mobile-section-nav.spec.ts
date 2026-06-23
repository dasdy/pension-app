import { expect, test } from './coverage-fixture'

test.use({ viewport: { width: 390, height: 844 } })

test('mobile section nav lists every section and jumps to it', async ({ page }) => {
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Sections' })
  await expect(nav).toBeVisible()

  // All seven section chips are present.
  const labels = [
    'Enough?',
    'Where it goes',
    'How it grows',
    'Bad markets',
    'Income & levers',
    'Benefits & costs',
    'Year by year',
  ]
  for (const label of labels) {
    await expect(nav.getByRole('button', { name: label, exact: true })).toBeVisible()
  }

  // At the top, the first chip is current.
  await expect(nav.getByRole('button', { name: 'Enough?', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  )

  // Tapping a chip scrolls the matching section heading into view.
  await nav.getByRole('button', { name: 'Bad markets', exact: true }).click()
  const markets = page.getByRole('heading', { name: 'What if markets misbehave?' })
  await expect(markets).toBeInViewport()
  // and marks that chip current.
  await expect(nav.getByRole('button', { name: 'Bad markets', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  )

  // Jumping to the last section scrolls the canvas deep toward its end and marks
  // that chip current. (Assert the settled scroll position rather than a thin
  // divider's viewport intersection, which races with the smooth-scroll
  // animation when jumps are chained.)
  await nav.getByRole('button', { name: 'Year by year', exact: true }).click()
  await expect(nav.getByRole('button', { name: 'Year by year', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  )
  await expect
    .poll(() =>
      page
        .locator('.m-canvas')
        .evaluate((el) => el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)),
    )
    .toBeGreaterThan(0.45)
})

test('section nav scrollspy updates the current chip while scrolling', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Sections' })

  // Scroll the canvas down past the first section and into "Where it goes".
  await page.evaluate(() => {
    document.getElementById('m-sec-where')?.scrollIntoView()
  })

  await expect(nav.getByRole('button', { name: 'Where it goes', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  )
})
