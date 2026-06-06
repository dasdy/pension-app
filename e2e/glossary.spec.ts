import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

/**
 * Glossary terms are inline buttons that open a definition popover on click
 * (replacing the old native title tooltip). A term with an external reference
 * surfaces it as a "Learn more ↗" link inside the popover; a definition-only
 * term shows just the heading + body. Terms clicked inside an open (i) info
 * popover stack on top of it rather than dismissing it.
 *
 * The Assumptions/Input views are React.lazy; we wait for a bottom-of-view
 * element before interacting so the chunk has fully rendered (a late reflow
 * would otherwise fire a scroll event that dismisses the popover, matching the
 * intended scroll-to-close behaviour). Targets are pre-scrolled into view so
 * the click itself doesn't scroll either.
 */

const openAssumptions = async (page: Page) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Assumptions' })
    .click()
  // Bottom-most section heading — its visibility means the lazy view is laid out.
  await expect(page.getByRole('heading', { name: 'General limitations' })).toBeVisible()
}

const clickTerm = async (page: Page, name: string) => {
  const term = page.getByRole('button', { name }).first()
  await term.scrollIntoViewIfNeeded()
  await term.click()
  return term
}

test('term with an external reference opens a popover containing a Learn more link', async ({
  page,
}) => {
  await openAssumptions(page)
  await clickTerm(page, 'Monte Carlo')

  const pop = page.locator('.glossary-pop')
  await expect(pop).toBeVisible()
  await expect(pop.locator('.info-pop-title')).toHaveText('Monte Carlo')
  await expect(pop).toContainText(/random scenarios/i)
  const link = pop.locator('.info-pop-link')
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', /wikipedia\.org/)
  await expect(link).toHaveAttribute('target', '_blank')
})

test('assumptions product list links nameGloss products', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Country', { exact: true }).selectOption('de')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Assumptions' })
    .click()
  await expect(page.getByRole('heading', { name: 'General limitations' })).toBeVisible()

  const li = page.locator('li', { hasText: 'Available products' })
  const term = li.getByRole('button', { name: 'Tagesgeld / Festgeld' })
  await expect(term).toBeVisible()
  await expect(term).toHaveAttribute('data-glossary-term', 'tagesgeld')
  await term.scrollIntoViewIfNeeded()
  await term.click()
  await expect(page.locator('.glossary-pop')).toBeVisible()
})

test('definition-only term opens a popover with no external link', async ({ page }) => {
  await openAssumptions(page)
  await clickTerm(page, 'state bonuses')

  const pop = page.locator('.glossary-pop')
  await expect(pop).toBeVisible()
  // Heading is the glossary label (singular), body is the definition.
  await expect(pop.locator('.info-pop-title')).toHaveText('state bonus')
  await expect(pop).toContainText(/Government top-up/i)
  await expect(pop.locator('.info-pop-link')).toHaveCount(0)
})

test('Escape and outside-click dismiss the popover', async ({ page }) => {
  await openAssumptions(page)
  await clickTerm(page, 'Monte Carlo')
  await expect(page.locator('.glossary-pop')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(page.locator('.glossary-pop')).toHaveCount(0)

  // Re-open, then dismiss by clicking neutral page chrome.
  await clickTerm(page, 'Monte Carlo')
  await expect(page.locator('.glossary-pop')).toBeVisible()
  await page.getByRole('heading', { name: 'Modelling assumptions' }).click()
  await expect(page.locator('.glossary-pop')).toHaveCount(0)
})

test('a glossary term inside an (i) popover stacks; clicking the parent closes only the term', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Input' })
    .click()

  // Open the "How simulations work here" (i) popover (it embeds a Monte Carlo
  // term). Pre-scroll + visibility wait so the lazy inputs view is settled and
  // a reflow scroll can't dismiss the popover mid-test.
  const infoBtn = page.getByRole('button', { name: 'More info: How simulations work here' })
  await infoBtn.scrollIntoViewIfNeeded()
  await infoBtn.click()
  const info = page.getByRole('dialog', { name: 'How simulations work here' })
  await expect(info).toBeVisible()

  // Click the nested glossary term: both popovers are now visible (stacked).
  await info.getByRole('button', { name: 'Monte Carlo' }).click()
  const glossary = page.getByRole('dialog', { name: 'Monte Carlo' })
  await expect(glossary).toBeVisible()
  await expect(info).toBeVisible()

  // Clicking the parent info popover closes the topmost (glossary) only.
  await info.locator('.info-pop-title').click()
  await expect(glossary).toHaveCount(0)
  await expect(info).toBeVisible()
})
