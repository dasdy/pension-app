import { expect, test } from './coverage-fixture'

test.use({ viewport: { width: 390, height: 844 } })

test('mobile adequacy card uses bar meters, not the old radial gauge', async ({ page }) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Replacement rate & spending' }) })
  await expect(card).toBeVisible()

  // Two horizontal bar meters (replacement rate + spending coverage).
  await expect(
    card.getByRole('figure', { name: /Replacement rate .* percent of net salary/ }),
  ).toBeVisible()
  await expect(
    card.getByRole('figure', { name: /Spending coverage .* percent of your target/ }),
  ).toBeVisible()
  await expect(card.locator('.meter-track')).toHaveCount(2)

  // The legacy ECharts radial gauge is gone everywhere on the canvas.
  await expect(page.getByLabel('Replacement gauge')).toHaveCount(0)
})

test('mobile shows the living-standards band meter with a legend', async ({ page }) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: /Versus .* living standards/ }) })
  await expect(card).toBeVisible()
  await expect(card.getByRole('figure', { name: /Projected income .* band/ })).toBeVisible()
  await expect(card.getByText('comfortable', { exact: false })).toBeVisible()
})

test('mobile renders the newly-added Visuals charts', async ({ page }) => {
  await page.goto('/')

  const headings = [
    'Saving, then withdrawals',
    'Portfolio over your lifetime',
    'Where it grows to',
    'Which pot funds each year?',
  ]
  for (const name of headings) {
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }

  // The compound-growth readout sits under its chart.
  const grow = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Where it grows to' }) })
  await expect(grow.locator('canvas, svg').first()).toBeVisible()
})

test('mobile roadmap is a vertical HTML timeline, not a scaled SVG', async ({ page }) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Saving, then withdrawals' }) })
  await expect(card).toBeVisible()

  // Vertical timeline built from real text — no SVG to shrink into illegibility.
  const roadmap = card.locator('.m-roadmap')
  await expect(roadmap).toBeVisible()
  await expect(card.locator('svg')).toHaveCount(0)

  // Three milestone stops and both phase legs are present and readable.
  await expect(roadmap.getByText('Today', { exact: true })).toBeVisible()
  await expect(roadmap.getByText(/Retirement · age/)).toBeVisible()
  await expect(roadmap.getByText('Life expectancy', { exact: true })).toBeVisible()
  await expect(roadmap.getByText(/Accumulating ·/)).toBeVisible()
  await expect(roadmap.getByText(/Drawing down ·/)).toBeVisible()

  // The vertical journey actually flows top→bottom: today sits above life expectancy.
  const todayBox = await roadmap.getByText('Today', { exact: true }).boundingBox()
  const endBox = await roadmap.getByText('Life expectancy', { exact: true }).boundingBox()
  expect(todayBox).not.toBeNull()
  expect(endBox).not.toBeNull()
  if (todayBox && endBox) expect(endBox.y).toBeGreaterThan(todayBox.y)
})

test('mobile renders the Monte-Carlo-derived cards once simulation resolves', async ({ page }) => {
  await page.goto('/')

  // Survival curve + ending-balance distribution only appear when the worker returns.
  await expect(page.getByRole('heading', { name: 'Will the money still be there?' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /What might be left at age/ })).toBeVisible()
  await expect(page.getByLabel('Portfolio survival by age')).toBeVisible()
  await expect(page.getByLabel('Ending-balance distribution')).toBeVisible()
})

test('mobile surfaces the dashboard tables grouped under Benefits & costs', async ({ page }) => {
  await page.goto('/')

  // Goal-seek card (its own card chrome, reused from the dashboard).
  await expect(page.getByRole('heading', { name: 'Reach your target' })).toBeVisible()

  // Reused dashboard tables.
  await expect(page.getByRole('heading', { name: "Today's money or future money?" })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Does the draining order change your tax bill?' }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Spend the pot, or take a fixed %?' }),
  ).toBeVisible()
})

test('mobile groups the canvas into labelled sections', async ({ page }) => {
  await page.goto('/')

  for (const name of [
    'Will it be enough?',
    'Where it goes',
    'How it grows',
    'Market path simulations',
    'Income and inputs',
    'Benefits & costs',
    'Year by year',
  ]) {
    await expect(
      page
        .getByRole('heading', { name, level: 2, exact: true })
        .and(page.locator('.m-section-label')),
    ).toBeVisible()
  }
})
