import { expect, test } from './coverage-fixture'

test.use({ viewport: { width: 390, height: 844 } })

test('mobile Sankey renders as a vertical 3-tier SVG, no horizontal scroll', async ({ page }) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'From salary to retirement income' }) })
  await expect(card).toBeVisible()
  const svg = card.locator('figure[aria-label*="Money flow"] svg')
  await expect(svg).toBeVisible()
  // Three tier captions stacked top→bottom.
  await expect(svg.locator('text', { hasText: 'YOU PUT IN' })).toBeVisible()
  await expect(svg.locator('text', { hasText: 'IT GROWS IN' })).toBeVisible()
  await expect(svg.locator('text', { hasText: /INCOME @/ })).toBeVisible()
  // No legacy horizontal-scroll wrapper.
  await expect(card.locator('div[style*="overflowX"], div[style*="overflow-x"]')).toHaveCount(0)
})

test('mobile tornado has the segmented control, ≥5 rows, and toggle changes baseline', async ({
  page,
}) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Which input changes the result most?' }) })
  await expect(card).toBeVisible()

  const group = card.getByRole('group', { name: 'Tornado comparison metric' })
  await expect(group).toBeVisible()
  await expect(group.getByRole('button', { name: 'Portfolio' })).toBeVisible()
  await expect(group.getByRole('button', { name: 'Monthly pension' })).toBeVisible()

  // Lever rows.
  const rows = card.locator('.m-tornado-row')
  expect(await rows.count()).toBeGreaterThanOrEqual(5)

  // Switching mode changes the baseline label format (adds "/mo").
  const baselineSpan = card.getByText('Baseline').first()
  await expect(baselineSpan).toBeVisible()
  await group.getByRole('button', { name: 'Monthly pension' }).click()
  await expect(card.getByText(/\/mo/)).toBeVisible()
})

test('mobile contributions donut renders with center total and per-product legend', async ({
  page,
}) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'What you put in' }) })
  await expect(card).toBeVisible()
  const svg = card.locator('figure[aria-label*="Monthly contributions"] svg')
  await expect(svg).toBeVisible()
  // Center sub-label.
  await expect(svg.locator('text', { hasText: '/ month' })).toBeVisible()
  // Legend has entries (one per non-zero product).
  // Each legend row exposes a percentage like "50%".
  await expect(card.locator('.num').filter({ hasText: /%$/ }).first()).toBeVisible()
})

test('mobile retirement-FV donut renders with "at retirement" sub-label', async ({ page }) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'By product at retirement' }) })
  await expect(card).toBeVisible()
  const svg = card.locator('figure[aria-label*="Portfolio at retirement"] svg')
  await expect(svg).toBeVisible()
  await expect(svg.locator('text', { hasText: 'at retirement' })).toBeVisible()
})

test('mobile waterfall stacks label above a full-width bar per row', async ({ page }) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Monthly income' }) })
  await expect(card).toBeVisible()

  const rows = card.locator('.m-waterfall-row')
  expect(await rows.count()).toBe(5)

  // Each row has a head (label + amount) above a bar track.
  await expect(card.locator('.m-waterfall-head').first()).toBeVisible()
  await expect(card.locator('.m-waterfall-bar-track').first()).toBeVisible()

  // The bar fills sit in their own row below the label — assert vertical stacking
  // by comparing bounding boxes within the first row.
  const firstRow = rows.first()
  const headBox = await firstRow.locator('.m-waterfall-head').boundingBox()
  const trackBox = await firstRow.locator('.m-waterfall-bar-track').boundingBox()
  expect(headBox).not.toBeNull()
  expect(trackBox).not.toBeNull()
  if (headBox && trackBox) {
    expect(trackBox.y).toBeGreaterThan(headBox.y + headBox.height - 1)
  }
})

test('mobile year-by-year is a milestone list with bars, retire + lifeExp rows present', async ({
  page,
}) => {
  await page.goto('/')

  const card = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Year by year' }) })
  await expect(card).toBeVisible()

  const rows = card.locator('.m-year-row')
  expect(await rows.count()).toBeGreaterThanOrEqual(3)
  // Bar-fill elements present on every row (the youngest row may have width 0).
  await expect(card.locator('.m-year-bar-fill')).toHaveCount(await rows.count())
  // The retirement row's bar should be tall enough to render — assert any row has a measurable width.
  const widths = await card
    .locator('.m-year-bar-fill')
    .evaluateAll((els) => els.map((el) => parseFloat((el as HTMLElement).style.width)))
  expect(widths.some((w) => w > 5)).toBe(true)
  // At least one accumulating and one drawdown row.
  await expect(card.locator('[data-phase="accumulating"]')).not.toHaveCount(0)
  await expect(card.locator('[data-phase="drawdown"]')).not.toHaveCount(0)
})
