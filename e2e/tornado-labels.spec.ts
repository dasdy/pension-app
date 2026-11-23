import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Sensitivity tornado layout (handoffs 08 § Tornado and 10 § non-colour cue).
// - Each value label sits just past its bar end, on the side away from zero, inside its own
//   half. It never overlaps the bar and never crosses the zero axis.
// - Row labels stay inside the label column: a long label like "Hold contributions flat
//   (vs inflation-linked)" wraps there instead of running into the bars.
// - Direction is not colour-only: a negative bar is hatched, every value carries a sign, and
//   the desktop axis says which side is worse and which is better, as the mobile one does.

const MOBILE = { width: 390, height: 844 }

async function openVisuals(page: Page, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport)
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main views' })
    .getByRole('button', { name: 'Visuals' })
    .click()
}

async function switchToUk(page: Page) {
  await page
    .getByRole('group', { name: 'Language' })
    .first()
    .getByRole('button', { name: 'УКР' })
    .click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
}

const desktopTornado = (page: Page) =>
  page.locator('figure').filter({ has: page.locator('.tornado-row') })

interface Box {
  left: number
  right: number
  width: number
}

/** Geometry of every desktop row: the label, both halves, bars and value labels. */
async function readRows(figure: Locator) {
  return figure.locator('.tornado-row').evaluateAll((rows) => {
    const box = (el: Element | null): Box => {
      const r = el!.getBoundingClientRect()
      return { left: r.left, right: r.right, width: r.width }
    }
    return rows.map((row) => {
      const label = row.querySelector('.tornado-label')!
      return {
        id: row.getAttribute('data-tornado-row'),
        label: box(label),
        labelOverflows: label.scrollWidth > label.clientWidth + 1,
        sides: (['lo', 'hi'] as const).map((side) => {
          const bar = row.querySelector(`.tornado-bar[data-side="${side}"]`)!
          return {
            side,
            half: box(bar.closest('.tornado-half')),
            bar: box(bar),
            value: box(row.querySelector(`[data-tornado-value="${side}"]`)),
            sign: bar.getAttribute('data-sign'),
            hatch: getComputedStyle(bar).backgroundImage,
            text: row.querySelector(`[data-tornado-value="${side}"]`)!.textContent ?? '',
          }
        }),
      }
    })
  })
}

async function expectCleanLayout(figure: Locator) {
  const rows = await readRows(figure)
  expect(rows.length).toBeGreaterThan(4)
  for (const row of rows) {
    const at = `row ${row.id}`
    expect(row.labelOverflows, `${at}: label overflows its column`).toBe(false)
    expect(row.label.right, `${at}: label runs into the bars`).toBeLessThanOrEqual(
      row.sides[0].half.left + 1,
    )
    for (const s of row.sides) {
      const where = `${at} ${s.side}`
      // Inside its own half: never across the zero axis, never past the plot edge.
      expect(s.value.left, `${where}: value leaves its half`).toBeGreaterThanOrEqual(
        s.half.left - 1,
      )
      expect(s.value.right, `${where}: value leaves its half`).toBeLessThanOrEqual(s.half.right + 1)
      // Just past the bar end, on the side away from zero.
      if (s.side === 'lo') {
        expect(s.value.right, `${where}: value overlaps its bar`).toBeLessThanOrEqual(
          s.bar.left - 2,
        )
      } else {
        expect(s.value.left, `${where}: value overlaps its bar`).toBeGreaterThanOrEqual(
          s.bar.right + 2,
        )
      }
      // Non-colour cue: the sign is in the text, and a negative bar is hatched.
      expect(s.text, `${where}: unsigned value`).toMatch(/^[+−]/)
      expect(s.sign).toBe(s.text.startsWith('−') ? 'neg' : 'pos')
      if (s.sign === 'neg')
        expect(s.hatch, `${where}: negative bar not hatched`).toContain('repeating-linear-gradient')
      else expect(s.hatch, `${where}: positive bar hatched`).toBe('none')
    }
  }
}

async function setMetric(figure: Locator, name: string) {
  const button = figure.getByRole('button', { name, exact: true })
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
}

for (const width of [1440, 1024]) {
  test(`desktop tornado: values clear their bars, labels stay in their column (${width}px)`, async ({
    page,
  }, testInfo) => {
    await openVisuals(page, { width, height: 900 })
    const figure = desktopTornado(page)
    await figure.scrollIntoViewIfNeeded()
    await expect(figure).toBeVisible()

    await figure.screenshot({ path: testInfo.outputPath(`tornado-portfolio-${width}.png`) })
    await expectCleanLayout(figure)

    await setMetric(figure, 'Monthly pension')
    await figure.screenshot({ path: testInfo.outputPath(`tornado-pension-${width}.png`) })
    await expectCleanLayout(figure)
  })
}

test('desktop tornado: Ukrainian labels and values fit too (1024px)', async ({
  page,
}, testInfo) => {
  await openVisuals(page, { width: 1024, height: 900 })
  await switchToUk(page)
  const figure = desktopTornado(page)
  await figure.scrollIntoViewIfNeeded()
  await figure.screenshot({ path: testInfo.outputPath('tornado-uk-1024.png') })
  await expectCleanLayout(figure)
})

test('desktop tornado: the axis names the worse and better sides', async ({ page }) => {
  await openVisuals(page, { width: 1440, height: 900 })
  const caption = desktopTornado(page).locator('.tornado-axis-caption')
  await expect(caption).toBeVisible()
  await expect(caption).toContainText('worse')
  await expect(caption).toContainText('better')
})

test('mobile tornado: negative bars are hatched, positive bars are plain', async ({
  page,
}, testInfo) => {
  await page.setViewportSize(MOBILE)
  await page.goto('/')
  const figure = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'Which input changes the result most?' }) })
    .locator('figure')
  await figure.scrollIntoViewIfNeeded()
  await expect(figure).toBeVisible()

  const bars = await figure.locator('.m-tornado-bar').evaluateAll((els) =>
    els
      .filter((el) => el.getBoundingClientRect().width > 0)
      .map((el) => ({
        sign: el.getAttribute('data-sign'),
        bg: getComputedStyle(el).backgroundImage,
      })),
  )
  expect(bars.some((b) => b.sign === 'neg')).toBe(true)
  for (const b of bars) {
    if (b.sign === 'neg') expect(b.bg).toContain('repeating-linear-gradient')
    else expect(b.bg).toBe('none')
  }
  await figure.screenshot({ path: testInfo.outputPath('tornado-mobile.png') })
})
