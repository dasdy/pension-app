import { expect, test } from '@playwright/test'

/**
 * Each country's payroll breakdown note in the Net Salary widget should expose
 * at least one glossary entry — either a Wikipedia <a class="glossary-link">
 * for well-known acronyms, or a tooltip-only <span class="glossary-link"> for
 * project-specific phrasing.
 *
 * CZ is intentionally excluded: its employee note ("social 7.1% · health 4.5%
 * · income tax 15% − 2 570 Kč credit") is plain English with no abbreviations
 * to link. The CZ paušál contractor mode is covered by its own coverage below.
 */
const COUNTRIES_WITH_GLOSSARY = ['pl', 'uk', 'us', 'ca', 'nl', 'es', 'pt', 'hr', 'ua']

test.describe('payroll breakdown glossary links', () => {
  for (const id of COUNTRIES_WITH_GLOSSARY) {
    test(`${id}: breakdown note exposes glossary links`, async ({ page }) => {
      await page.goto('/')
      await page.getByLabel('Country').selectOption(id)

      const note = page.locator('.derived-breakdown')
      await expect(note).toBeVisible()

      // At least one glossary marker (anchor or tooltip span) in the note.
      const links = note.locator('.glossary-link')
      await expect(links.first()).toBeVisible()
      expect(await links.count()).toBeGreaterThan(0)

      // The first link must carry a tooltip explanation.
      const title = await links.first().getAttribute('title')
      expect(title && title.length > 0).toBe(true)
    })
  }

  test('cz paušál contractor mode links the paušál term', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Country').selectOption('cz')
    await page.getByLabel(/working as OSVČ/i).check()

    const note = page.locator('.derived-breakdown')
    await expect(note.locator('.glossary-link').first()).toBeVisible()
  })
})
