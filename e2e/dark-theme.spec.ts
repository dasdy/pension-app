import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Handoff 12 § Dark theme: a warm-charcoal token set behind `<html data-theme>`, following the OS
// by default, with an Auto / Light / Dark switch; charts use the dark ECharts theme.

const bodyBg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const luminance = (rgb: string) => {
  const [r, g, b] = (rgb.match(/\d+/g) ?? []).map(Number)
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('follows the OS setting by default', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect.poll(async () => luminance(await bodyBg(page))).toBeLessThan(0.15)

    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect.poll(async () => luminance(await bodyBg(page))).toBeGreaterThan(0.9)
  })

  test('the switch overrides the OS and persists across a reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const group = page.getByRole('group', { name: 'Colour theme' }).first()
    await group.getByRole('button', { name: 'Dark' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(group.getByRole('button', { name: 'Dark' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

    await page
      .getByRole('group', { name: 'Colour theme' })
      .first()
      .getByRole('button', { name: 'Auto' })
      .click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })

  test('dark charts draw light text, not the light-theme ink', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await page.getByRole('navigation').getByRole('button', { name: 'Visuals' }).click()
    const chart = page.locator('figure svg').first()
    await chart.scrollIntoViewIfNeeded()
    await expect(chart.locator('text').first()).toBeAttached()
    const fills = await page
      .locator('figure svg text')
      .evaluateAll((els) => els.map((el) => (el.getAttribute('fill') ?? '').toLowerCase()))
    expect(fills.length).toBeGreaterThan(0)
    // The light theme's ink (#1f1d1a) and muted (#6b6762) would be unreadable on charcoal.
    expect(fills.filter((f) => f.includes('#1f1d1a') || f.includes('31,29,26'))).toEqual([])
    expect(fills.filter((f) => f.includes('#6b6762'))).toEqual([])
  })
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the menu carries the theme switch', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    const menu = page.getByRole('dialog', { name: 'App menu' })
    await menu
      .getByRole('group', { name: 'Colour theme' })
      .getByRole('button', { name: 'Dark' })
      .click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect.poll(async () => luminance(await bodyBg(page))).toBeLessThan(0.15)
  })
})
