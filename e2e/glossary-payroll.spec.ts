import { expect, test } from './coverage-fixture'

/**
 * Each country's payroll breakdown note in the Net Salary widget should expose
 * at least one glossary entry. Glossary terms render as inline
 * <button class="glossary-link" data-glossary-term="…"> — clicking one opens a
 * definition popover (see GlossaryPopoverHost); there is no longer a native
 * title tooltip.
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

      // At least one glossary term in the note, and it carries the term key
      // that the popover host resolves on click.
      const links = note.locator('.glossary-link')
      await expect(links.first()).toBeVisible()
      expect(await links.count()).toBeGreaterThan(0)

      const term = await links.first().getAttribute('data-glossary-term')
      expect(term && term.length > 0).toBe(true)

      // Clicking opens the definition popover.
      await links.first().click()
      await expect(page.locator('.glossary-pop')).toBeVisible()
    })
  }

  test('cz paušál contractor mode links the paušál term', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Country').selectOption('cz')
    await page.getByLabel(/working as OSVČ/i).check()

    const note = page.locator('.derived-breakdown')
    await expect(note.locator('.glossary-link').first()).toBeVisible()
  })

  test('assumptions tab renders payroll note as JSX, not raw HTML', async ({ page }) => {
    await page.goto('/')
    // Pick a country whose note has a glossary term — PT references IRS.
    await page.getByLabel('Country').selectOption('pt')
    await page
      .getByRole('navigation', { name: 'Main views' })
      .getByRole('button', { name: 'Assumptions' })
      .click()
    // Assumptions is React.lazy; wait for the bottom-most section so the chunk
    // is fully laid out and a late reflow can't fire a scroll that dismisses the
    // popover (the intended scroll-to-close behaviour — see glossary.spec.ts).
    await expect(page.getByRole('heading', { name: 'General limitations' })).toBeVisible()

    // The Assumptions sentence interpolates the HTML string; after rendering it
    // must be a real <button> term, not literal markup leaking as text.
    const li = page.getByText('Working-life net salary uses a simplified Portugal payroll')
    const term = li.locator('button.glossary-link', { hasText: 'IRS' })
    await expect(term).toBeVisible()
    await expect(term).toHaveAttribute('data-glossary-term', 'irs')
    await expect(li).not.toContainText('<button class=')
    await expect(li).not.toContainText('<a class=')

    // Pre-scroll so the click itself doesn't scroll (which would close the
    // popover), then clicking surfaces the definition + external link.
    await term.scrollIntoViewIfNeeded()
    await term.click()
    const pop = page.locator('.glossary-pop')
    await expect(pop).toBeVisible()
    await expect(pop).toContainText(/Imposto sobre o Rendimento/)
    await expect(pop.locator('.info-pop-link')).toBeVisible()
  })
})
