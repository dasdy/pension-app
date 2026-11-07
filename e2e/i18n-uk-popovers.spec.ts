import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'
import { attachJsErrorCollector } from './js-error-collector'

// Phase 4 of docs/plans/i18n-uk.md: in UK mode the (i) info popovers and the glossary
// popovers render Ukrainian — titles, bodies, link text and inline glossary labels
// (both `{{gl:term}}` defaults and translated `{{gl:term|text}}` custom text).

const RAW_KEY = /\b(common|inputs|dashboard|charts|info|glossary|countries|assumptions|faq):[a-z]/

async function switchToUk(page: Page) {
  await page
    .getByRole('group', { name: 'Language' })
    .first()
    .getByRole('button', { name: 'УКР' })
    .click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
}

async function expectNoRawKeys(scope: Locator) {
  const text = await scope.innerText()
  expect(text).not.toContain('{{')
  expect(text).not.toMatch(RAW_KEY)
}

test('info and glossary popovers render in Ukrainian', async ({ page }) => {
  const errors = attachJsErrorCollector(page)
  await page.goto('/')
  await switchToUk(page)
  await page
    .getByRole('navigation', { name: 'Основні розділи' })
    .getByRole('button', { name: 'Вхідні дані' })
    .click()

  // (i) popover: translated title (also in the button's aria-label), body and link text.
  const infoBtn = page.getByRole('button', { name: /^Докладніше: Комісії \/ сукупний/ }).first()
  await infoBtn.scrollIntoViewIfNeeded()
  await infoBtn.click()
  const info = page.locator('.info-pop').filter({ hasText: 'Комісії / сукупний' })
  await expect(info.locator('.info-pop-title')).toHaveText(
    'Комісії / сукупний коефіцієнт витрат (TER)',
  )
  await expect(info.locator('.info-pop-body')).toContainText('пасивні індексні')
  await expect(info.locator('.info-pop-body')).not.toContainText('passive index')
  await expect(info.locator('.info-pop-link')).toHaveText(/Вікіпедія/)
  await expectNoRawKeys(info)

  // Inline glossary buttons: a translated custom label and a default label.
  const body = info.locator('.info-pop-body')
  await expect(body.locator('[data-glossary-term="drawdown"]')).toHaveText('фаза виплат')
  const mc = body.locator('[data-glossary-term="monteCarlo"]')
  await expect(mc).toHaveText('Монте-Карло')

  // Clicking a term stacks the glossary popover with the Ukrainian label + definition.
  await mc.click()
  const gloss = page.locator('.glossary-pop')
  await expect(gloss).toBeVisible()
  await expect(gloss.locator('.info-pop-title')).toHaveText('Монте-Карло')
  await expect(gloss).toContainText('випадкових сценаріїв')
  await expect(gloss.locator('.info-pop-link')).toHaveAttribute('href', /wikipedia\.org/)
  await expectNoRawKeys(gloss)

  expect(errors).toEqual([])
})
