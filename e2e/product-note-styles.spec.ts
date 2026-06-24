import { expect, test } from './coverage-fixture'

// Regression: the tax-deduction readout under the DIP product used to render
// with browser-default link styling (bright blue underline) and the
// "Net of fees" line wrapped its label in the .num monospace class. Both
// violated the muted/terracotta + proportional-text convention.

test('product note styling matches app conventions', async ({ page }) => {
  await page.goto('/')

  // 1. "Net of fees in …" wrapper is NOT monospace — only the percentage
  //    spans inside it are.
  const netOfFees = page.locator('.product-effective-return').first()
  await expect(netOfFees).toBeVisible()
  const wrapperFont = await netOfFees.evaluate((el) => getComputedStyle(el).fontFamily)
  expect(wrapperFont.toLowerCase()).not.toContain('jetbrains mono')
  expect(wrapperFont.toLowerCase()).not.toContain('monospace')

  const innerNum = netOfFees.locator('.num').first()
  await expect(innerNum).toBeVisible()
  const innerFont = await innerNum.evaluate((el) => getComputedStyle(el).fontFamily)
  expect(innerFont.toLowerCase()).toMatch(/mono/)

  // 2. The "tax deduction" glossary link inside .product-cap-readout uses
  //    the terracotta accent (same as the other scoped glossary-link
  //    containers), not the default browser link color.
  const taxLink = page.locator('.product-cap-readout .glossary-link').first()
  await expect(taxLink).toBeVisible()
  const linkColor = await taxLink.evaluate((el) => getComputedStyle(el).color)
  const terracottaLink = await taxLink.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--terracotta-link').trim(),
  )
  // Resolve --terracotta-link to its computed rgb form via a probe element.
  const expectedColor = await page.evaluate((tc) => {
    const probe = document.createElement('span')
    probe.style.color = tc
    document.body.appendChild(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    return c
  }, terracottaLink)
  expect(linkColor).toBe(expectedColor)
})
