import { expect, test } from './coverage-fixture'

// The 12px text floor (handoff 03) enlarged dense mobile labels. Guard against them pushing the
// phone layout wider than the viewport, and attach a full-canvas capture for visual review.
test.use({ viewport: { width: 390, height: 844 } })

test('mobile canvas has no horizontal overflow at 390px with the 12px floor', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  const canvas = page.locator('.m-canvas')
  await expect(canvas).toBeVisible()
  // Wait for the Monte Carlo cards so the whole canvas is rendered.
  await expect(page.locator('.m-canvas [aria-busy="false"]').first()).toBeAttached()

  const overflow = await canvas.evaluate((el) => {
    const limit = el.getBoundingClientRect().right + 1
    const wide = el.scrollWidth > el.clientWidth + 1
    const offenders = [...el.querySelectorAll<HTMLElement>('*')]
      .filter((n) => {
        if (n.closest('svg, canvas, .sr-only, [data-allow-overflow]')) return false
        const r = n.getBoundingClientRect()
        return r.width > 0 && r.right > limit && getComputedStyle(n).position !== 'fixed'
      })
      .slice(0, 10)
      .map((n) => `${n.tagName.toLowerCase()}.${n.className}`)
    return { wide, offenders }
  })
  expect(overflow).toEqual({ wide: false, offenders: [] })

  // The canvas scrolls inside a fixed shell; release the locks so a full-page capture shows it all.
  await page.addStyleTag({
    content: `.m-shell, .m-main, .m-canvas { position: static !important; height: auto !important;
      overflow: visible !important; inset: auto !important; }
      .m-sheet, .m-scrim { display: none !important; }`,
  })
  const shot = testInfo.outputPath('mobile-canvas.png')
  await page.screenshot({ path: shot, fullPage: true })
  await testInfo.attach('mobile-canvas', { path: shot, contentType: 'image/png' })
})
