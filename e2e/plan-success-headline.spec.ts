import { expect, test } from './coverage-fixture'
import { MC_PATH_COUNT } from '../src/lib/mcConfig'

// T2.12 — the Dashboard hero leads with the Monte Carlo plan-success probability, computed on a
// headline-only worker run (no SWR search / tornado). The Dashboard is the default tab, so the
// headline resolves without navigating anywhere; before the worker returns it shows a "Simulating…"
// placeholder. A populated "Plan success N%" pill plus its reframing sentence proves the round-trip.
test('Dashboard hero shows the Monte Carlo plan-success headline', async ({ page }) => {
  await page.goto('/')

  // The placeholder cites the path count; the resolved headline replaces it with the pill + sentence.
  const pill = page.getByText(/Plan success \d+%/)
  await expect(pill).toBeVisible()
  await expect(
    page.getByText(
      new RegExp(
        `Your investment pot lasts to age \\d+ in \\d+% of ${MC_PATH_COUNT} simulated markets`,
      ),
    ),
  ).toBeVisible()
  // The success % carries its binomial sampling-error band unless the rate pins to 0/100%. At default
  // inputs it sits mid-range, so the ±pp tag is present.
  await expect(page.getByText(/±\d+pp/)).toBeVisible()

  // The deterministic KPIs still lead the hero below the banner.
  await expect(page.getByRole('term').filter({ hasText: 'Total / month' })).toBeVisible()
})

// Handoff 09: the headline names what it measures (portfolio survival), adds the lifelong state
// pension, and frames the KPIs below conditionally. The pill colour carries the verdict, so the
// copy never says "only" or "optimistic".
test('plan-success headline is tone-neutral and names the state-pension floor', async ({
  page,
}) => {
  await page.goto('/')
  const headline = page.getByText(/Your investment pot lasts to age/)
  await expect(headline).toBeVisible()

  // CZ default state pension is 21 000 Kč/mo (formatted with the country locale).
  await expect(headline).toContainText(/21\s000\sKč\/mo state pension is paid for life either way/)
  await expect(headline).toContainText(
    'The figures below assume returns match your assumptions every year.',
  )
  await expect(headline).not.toContainText(/\bonly\b|optimistic/)
})

test('plan-success headline drops the state-pension clause when the pension is zero', async ({
  page,
}) => {
  await page.goto('/')
  const headline = page.getByText(/Your investment pot lasts to age/)
  await expect(headline).toContainText('state pension')

  await page.locator('summary', { hasText: '4. State pension' }).click()
  const input = page.getByLabel(/^Estimated monthly/)
  await input.fill('0')
  await input.blur()

  await expect(headline).toBeVisible()
  await expect(headline).not.toContainText('state pension')
})

// Handoff 07 decision: the deterministic goal-seek line holds only if returns match the
// assumptions, so it must not read as a flat "you're already on track" beside the MC odds.
test('goal-seek "on track" line is conditional on the return assumptions', async ({ page }) => {
  await page.goto('/')
  const target = page.locator('#goalseek-target')
  // A tiny target is always reachable at current contributions → the on-track branch.
  await target.fill('1')
  await target.blur()
  await expect(page.getByText(/on track if returns match your assumptions/)).toBeVisible()
  await expect(page.getByText(/already on track/)).toHaveCount(0)
})
