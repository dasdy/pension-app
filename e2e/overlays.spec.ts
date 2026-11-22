import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Every pop-up is built on one `Overlay` primitive (handoff 04). These specs pin its contract:
// Esc closes the topmost overlay only, focus returns to the opener, Tab stays inside a modal,
// and a popover opened inside a modal is usable (not inert behind it).

/** True when keyboard focus is inside `selector`. */
const focusInside = (page: Page, selector: string) =>
  page.evaluate((sel) => !!document.activeElement?.closest(sel), selector)

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  const openInputs = async (page: Page) => {
    await page.goto('/')
    await page
      .getByRole('navigation', { name: 'Main views' })
      .getByRole('button', { name: 'Input' })
      .click()
  }

  test('info popover: focus moves in, Esc closes and refocuses the (i) button', async ({
    page,
  }) => {
    await openInputs(page)
    const infoBtn = page.getByRole('button', { name: 'More info: How simulations work here' })
    await infoBtn.scrollIntoViewIfNeeded()
    // Let the scroll event from scrollIntoView fire first: popovers close on page scroll.
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    )
    await infoBtn.focus()
    await page.keyboard.press('Enter')
    const info = page.getByRole('dialog', { name: 'How simulations work here' })
    await expect(info).toBeVisible()
    await expect.poll(() => focusInside(page, '.info-pop')).toBe(true)

    await page.keyboard.press('Escape')
    await expect(info).toHaveCount(0)
    await expect(infoBtn).toBeFocused()
  })

  test('info popover: tabbing past the last control closes it and returns focus', async ({
    page,
  }) => {
    await openInputs(page)
    const infoBtn = page.getByRole('button', { name: 'More info: How simulations work here' })
    await infoBtn.scrollIntoViewIfNeeded()
    await infoBtn.click()
    const info = page.getByRole('dialog', { name: 'How simulations work here' })
    await expect(info).toBeVisible()

    const count = await info.locator('a[href], button').count()
    for (let i = 0; i <= count; i++) await page.keyboard.press('Tab')
    await expect(info).toHaveCount(0)
    await expect(infoBtn).toBeFocused()
  })

  test('Esc closes a nested glossary popover first, then its parent', async ({ page }) => {
    await openInputs(page)
    const infoBtn = page.getByRole('button', { name: 'More info: How simulations work here' })
    await infoBtn.scrollIntoViewIfNeeded()
    await infoBtn.click()
    const info = page.getByRole('dialog', { name: 'How simulations work here' })
    await info.getByRole('button', { name: 'Monte Carlo' }).click()
    const glossary = page.getByRole('dialog', { name: 'Monte Carlo' })
    await expect(glossary).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(glossary).toHaveCount(0)
    await expect(info).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(info).toHaveCount(0)
  })

  test('reset confirm: Esc cancels and focus returns to Reset', async ({ page }) => {
    await page.goto('/')
    const reset = page.getByRole('button', { name: 'Reset' })
    await reset.click()
    const dialog = page.getByRole('dialog', { name: 'Reset all inputs?' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(reset).toBeFocused()
  })

  test('results live region announces after an input change, not on load', async ({ page }) => {
    await page.goto('/')
    const status = page.locator('#main-content output[aria-live="polite"]')
    await expect(page.getByText(/Plan success \d+%/).first()).toBeVisible()
    await expect(status).toHaveText('')

    const salary = page.getByLabel(/^Gross salary/)
    await salary.fill('90000')
    await salary.blur()
    await expect(status).toContainText(/Results updated: plan success \d+%/, { timeout: 10_000 })
  })
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('menu: Tab stays inside, Esc closes and refocuses the menu button', async ({ page }) => {
    await page.goto('/')
    const menuBtn = page.getByRole('button', { name: 'Open menu' })
    await menuBtn.click()
    const menu = page.getByRole('dialog', { name: 'App menu' })
    await expect(menu).toBeVisible()

    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      expect(await focusInside(page, '.m-menu-sheet')).toBe(true)
    }

    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(menuBtn).toBeFocused()
  })

  test('menu: a tap on the backdrop closes it', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    const menu = page.getByRole('dialog', { name: 'App menu' })
    await expect(menu).toBeVisible()
    // Top of the viewport is backdrop; the sheet hugs the bottom.
    await page.mouse.click(195, 40)
    await expect(menu).toBeHidden()
  })

  test('Esc on the reset confirm closes only the confirm, not the menu', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    const menu = page.getByRole('dialog', { name: 'App menu' })
    await menu.getByRole('button', { name: 'Reset' }).click()
    const confirm = page.getByRole('dialog', { name: 'Reset all inputs?' })
    await expect(confirm).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(confirm).toHaveCount(0)
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('button', { name: 'Reset' })).toBeFocused()
  })

  test('sub-view: glossary popovers inside it work; Esc returns to the menu button', async ({
    page,
  }) => {
    await page.goto('/')
    const menuBtn = page.getByRole('button', { name: 'Open menu' })
    await menuBtn.click()
    await page
      .getByRole('dialog', { name: 'App menu' })
      .getByRole('button', { name: /Assumptions/ })
      .click()
    const sub = page.getByRole('dialog', { name: 'Assumptions' })
    await expect(sub).toBeVisible()
    await expect(sub.getByRole('button', { name: 'Back to dashboard' })).toBeFocused()

    // A popover opened inside the modal sub-view must not be inert behind it.
    const term = sub.getByRole('button', { name: 'Monte Carlo' }).first()
    await term.scrollIntoViewIfNeeded()
    await term.click()
    const glossary = page.getByRole('dialog', { name: 'Monte Carlo' })
    await expect(glossary).toBeVisible()
    await glossary.locator('.info-pop-link').click({ trial: true })

    await page.keyboard.press('Escape')
    await expect(glossary).toHaveCount(0)
    await expect(sub).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(sub).toHaveCount(0)
    await expect(menuBtn).toBeFocused()
  })
})
