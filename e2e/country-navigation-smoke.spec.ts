import type { Page } from '@playwright/test'
import { COUNTRIES } from '../src/lib/countries'
import { expect, test } from './coverage-fixture'
import { attachJsErrorCollector } from './js-error-collector'

const COUNTRY_IDS = COUNTRIES.map((c) => c.id)

const DESKTOP_TABS = ['Dashboard', 'Input', 'Visuals', 'Assumptions', 'FAQ'] as const
const LAZY_TABS = new Set(['Input', 'Visuals', 'Assumptions', 'FAQ'])

async function waitForLazyTab(page: Page) {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 })
}

async function visitDesktopTabs(page: Page) {
  const nav = page.getByRole('navigation', { name: 'Main views' })
  for (const tab of DESKTOP_TABS) {
    await nav.getByRole('button', { name: tab }).click()
    if (LAZY_TABS.has(tab)) await waitForLazyTab(page)
  }
}

async function selectMobileCountry(page: Page, id: string) {
  await page.getByRole('button', { name: 'Open menu' }).click()
  const menu = page.getByRole('dialog', { name: 'App menu' })
  await expect(menu).toBeVisible()
  await menu.getByRole('combobox').selectOption(id)
  await page.locator('.m-menu-backdrop').click()
  await expect(menu).toHaveCount(0)
}

async function visitMobileSurfaces(page: Page) {
  await expect(page.getByRole('region', { name: 'Projected retirement income' })).toBeVisible()

  const shell = page.locator('.m-shell')
  await page.getByRole('button', { name: 'Adjust ↑' }).click()
  await expect(shell).toHaveAttribute('data-detent', 'half')

  await page.getByRole('button', { name: 'Expand ↑' }).click()
  await expect(shell).toHaveAttribute('data-detent', 'full')

  await page.getByRole('button', { name: 'Collapse ↓' }).click()
  await expect(shell).toHaveAttribute('data-detent', 'peek')

  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: /Assumptions/ }).click()
  await expect(page.getByRole('dialog', { name: 'Assumptions' })).toBeVisible()
  await waitForLazyTab(page)
  await page.getByRole('button', { name: 'Back to dashboard' }).click()
  await expect(page.locator('.m-shell')).toBeVisible()

  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: /FAQ/ }).click()
  await expect(page.getByRole('dialog', { name: 'FAQ' })).toBeVisible()
  await waitForLazyTab(page)
  await page.getByRole('button', { name: 'Back to dashboard' }).click()
  await expect(page.locator('.m-shell')).toBeVisible()
}

test.describe('desktop country tab smoke', () => {
  for (const id of COUNTRY_IDS) {
    test(`${id}: all tabs without JS errors`, async ({ page }) => {
      const errors = attachJsErrorCollector(page)
      await page.goto('/')
      await page.getByLabel('Country', { exact: true }).selectOption(id)
      await visitDesktopTabs(page)
      expect(errors, errors.join('\n')).toEqual([])
    })
  }
})

test.describe('mobile country navigation smoke', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  for (const id of COUNTRY_IDS) {
    test(`${id}: hero, sheet, and sub-views without JS errors`, async ({ page }) => {
      const errors = attachJsErrorCollector(page)
      await page.goto('/')
      await selectMobileCountry(page, id)
      await visitMobileSurfaces(page)
      expect(errors, errors.join('\n')).toEqual([])
    })
  }
})
