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

  test('mobile live sheet has no serious WCAG violations', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await expect(page.locator('#main-content')).toBeVisible()
    await expectNoA11yViolations(page, 'Mobile live sheet')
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
