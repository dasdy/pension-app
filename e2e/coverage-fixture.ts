import { test as base, expect } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

const collectCoverage = process.env.COVERAGE === '1'
const outDir = join(process.cwd(), 'coverage', '.nyc_output')

if (collectCoverage) {
  mkdirSync(outDir, { recursive: true })
}

export const test = base.extend({
  page: async ({ page }, use) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page)
    if (!collectCoverage) return
    try {
      const cov = await page.evaluate(
        () => (window as unknown as { __coverage__?: unknown }).__coverage__,
      )
      if (cov && typeof cov === 'object') {
        const file = join(outDir, `e2e-${randomUUID()}.json`)
        writeFileSync(file, JSON.stringify(cov))
      }
    } catch {
      // Page may already be closed; that's fine.
    }
  },
})

export { expect }
