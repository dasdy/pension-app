import type { Locator, Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

// Money-flow Sankey labels (handoff 08 § Sankey label collisions).
// - Small income nodes are only a few px tall but carry a two-line label, so their labels used
//   to print on top of each other in the right column. Labels are now spread apart.
// - The left column's right-aligned labels ran past the card edge ("tate bonus"). Every label
//   now stays inside the SVG.
// - The mobile Sankey names its nodes in an HTML legend, so it never had the collision; its
//   SVG captions are checked for clipping and overlap all the same.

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

async function selectCountry(page: Page, id: string) {
  await page.getByLabel('Country', { exact: true }).first().selectOption(id)
}

/** The desktop Sankey <figure> (the mobile canvas doesn't render at these widths). */
const desktopSankey = (page: Page) => page.locator('figure[data-chart="money-flow-sankey"]')

interface Rect {
  text: string
  left: number
  right: number
  top: number
  bottom: number
}

/** Every visible <text> box in the chart, plus the SVG's own box. */
async function readTexts(figure: Locator) {
  return figure.locator('svg').evaluate((svg) => {
    const r = (el: Element) => el.getBoundingClientRect()
    const s = r(svg)
    const texts = [...svg.querySelectorAll('text')]
      .filter((el) => (el.textContent ?? '').trim() !== '')
      .map((el) => {
        const b = r(el)
        return {
          text: el.textContent ?? '',
          left: b.left,
          right: b.right,
          top: b.top,
          bottom: b.bottom,
        }
      })
    return { svg: { left: s.left, right: s.right, top: s.top, bottom: s.bottom }, texts }
  })
}

const overlaps = (a: Rect, b: Rect) =>
  a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1

/** `minTexts`: the desktop draws every node label in the SVG; mobile only its tier captions. */
async function expectCleanLabels(figure: Locator, minTexts = 10) {
  const { svg, texts } = await readTexts(figure)
  expect(texts.length).toBeGreaterThanOrEqual(minTexts)
  for (const t of texts) {
    expect(t.left, `"${t.text}" clipped on the left`).toBeGreaterThanOrEqual(svg.left - 1)
    expect(t.right, `"${t.text}" clipped on the right`).toBeLessThanOrEqual(svg.right + 1)
    expect(t.top, `"${t.text}" clipped at the top`).toBeGreaterThanOrEqual(svg.top - 1)
    expect(t.bottom, `"${t.text}" clipped at the bottom`).toBeLessThanOrEqual(svg.bottom + 1)
  }
  const collisions: string[] = []
  for (let i = 0; i < texts.length; i++)
    for (let j = i + 1; j < texts.length; j++)
      if (overlaps(texts[i], texts[j])) collisions.push(`"${texts[i].text}" × "${texts[j].text}"`)
  expect(collisions, 'overlapping Sankey labels').toEqual([])
}

/** Smallest rendered label size: each <text>'s font size × the SVG's scale (CSS px per unit). */
async function minRenderedFontPx(figure: Locator) {
  return figure.locator('svg').evaluate((svg) => {
    const scale = svg.getBoundingClientRect().width / (svg as SVGSVGElement).viewBox.baseVal.width
    return Math.min(
      ...[...svg.querySelectorAll('text')].map(
        (el) => parseFloat(getComputedStyle(el).fontSize) * scale,
      ),
    )
  })
}

for (const width of [1440, 1920]) {
  test(`desktop Sankey: labels don't collide or clip, and render at 12px or more (cz, ${width}px)`, async ({
    page,
  }, testInfo) => {
    await openVisuals(page, { width, height: 900 })
    const figure = desktopSankey(page)
    await figure.scrollIntoViewIfNeeded()
    await expect(figure).toBeVisible()
    await figure.screenshot({ path: testInfo.outputPath(`sankey-cz-${width}.png`) })
    await expectCleanLabels(figure)
    expect(await minRenderedFontPx(figure)).toBeGreaterThanOrEqual(12 - 0.01)
  })
}

test('desktop Sankey: Ukrainian labels fit too (cz, 1440px)', async ({ page }, testInfo) => {
  await openVisuals(page, { width: 1440, height: 900 })
  await switchToUk(page)
  const figure = desktopSankey(page)
  await figure.scrollIntoViewIfNeeded()
  await figure.screenshot({ path: testInfo.outputPath('sankey-cz-uk-1440.png') })
  await expectCleanLabels(figure)
  expect(await minRenderedFontPx(figure)).toBeGreaterThanOrEqual(12 - 0.01)
})

for (const width of [1024, 1280]) {
  test(`desktop Sankey: a narrow card gets the stacked layout (cz, ${width}px)`, async ({
    page,
  }, testInfo) => {
    await openVisuals(page, { width, height: 900 })
    await expect(desktopSankey(page)).toHaveCount(0)
    const narrow = page.locator('[data-chart="money-flow-sankey-narrow"]')
    await narrow.scrollIntoViewIfNeeded()
    await narrow.screenshot({ path: testInfo.outputPath(`sankey-narrow-${width}.png`) })
    const figure = narrow.locator('figure')
    await expectCleanLabels(figure, 4)
    expect(await minRenderedFontPx(figure)).toBeGreaterThanOrEqual(12 - 0.01)
  })
}

test('desktop Sankey: the busiest product list fits (uk, 1440px)', async ({ page }, testInfo) => {
  await openVisuals(page, { width: 1440, height: 900 })
  await selectCountry(page, 'uk')
  const figure = desktopSankey(page)
  await figure.scrollIntoViewIfNeeded()
  await figure.screenshot({ path: testInfo.outputPath('sankey-uk-1440.png') })
  await expectCleanLabels(figure)
})

test("mobile Sankey: captions don't collide or clip (cz, 390px)", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const figure = page
    .locator('.m-card')
    .filter({ has: page.getByRole('heading', { name: 'From salary to retirement income' }) })
    .locator('figure[aria-label*="Money flow"]')
  await figure.scrollIntoViewIfNeeded()
  await expect(figure).toBeVisible()
  await figure.screenshot({ path: testInfo.outputPath('sankey-mobile-cz.png') })
  // Node names live in an HTML legend under the SVG, so only the captions are checked here.
  await expectCleanLabels(figure, 4)
})
