import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './coverage-fixture'

async function expectNoA11yViolations(page: import('@playwright/test').Page, context: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()

  const violations = results.violations.filter(
    (v) => v.id !== 'scrollable-region-focusable', // ECharts canvas wrapper noise
  )

  expect(violations, `${context} a11y violations:\n${formatViolations(violations)}`).toEqual([])
}

function formatViolations(violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']) {
  return violations
    .map((v) => `- ${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.html).join('\n  ')}`)
    .join('\n')
}

test.describe('accessibility', () => {
  test('desktop dashboard has no serious WCAG violations', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await expect(page.locator('#main-content')).toBeVisible()
    await expectNoA11yViolations(page, 'Desktop dashboard')
  })

  test('desktop inputs tab has no serious WCAG violations', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await page
      .getByRole('navigation', { name: 'Main views' })
      .getByRole('button', { name: 'Input' })
      .click()
    await expect(page.getByRole('form', { name: 'Your inputs' })).toBeVisible()
    await expectNoA11yViolations(page, 'Desktop inputs')
  })

  test('desktop visuals tab has no serious WCAG violations', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await page
      .getByRole('navigation', { name: 'Main views' })
      .getByRole('button', { name: 'Visuals' })
      .click()
    // Wait for the Monte Carlo run so its readouts (percentile strips, pills) are scanned too.
    await expect(
      page.getByText(/Highest fixed rate that survived 90% of simulated paths/i),
    ).toBeVisible()
    await expectNoA11yViolations(page, 'Desktop visuals')
  })

  for (const tab of ['Assumptions', 'FAQ'] as const) {
    test(`desktop ${tab} tab has no serious WCAG violations`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto('/')
      const nav = page.getByRole('navigation', { name: 'Main views' })
      await nav.getByRole('button', { name: tab }).click()
      await expect(nav.getByRole('button', { name: tab })).toHaveClass(/active/)
      await expect(page.locator('#main-content h2, #main-content h3').first()).toBeVisible()
      await expectNoA11yViolations(page, `Desktop ${tab}`)
    })
  }

  test('mobile live sheet has no serious WCAG violations', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await expect(page.locator('#main-content')).toBeVisible()
    await expectNoA11yViolations(page, 'Mobile live sheet')
  })

  test('mobile menu (modal) has no serious WCAG violations', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.getByRole('dialog', { name: 'App menu' })).toBeVisible()
    await expectNoA11yViolations(page, 'Mobile menu')
  })

  test('skip link targets main content', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await page.getByRole('link', { name: 'Skip to main content' }).focus()
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#main-content')).toBeFocused()
  })
})
