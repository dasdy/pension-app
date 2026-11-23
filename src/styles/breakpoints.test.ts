import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MOBILE_MAX_PX, MOBILE_QUERY } from '../lib/breakpoints'

/**
 * One breakpoint (handoff 05 § Breakpoints): CSS can't import `MOBILE_MAX_PX`, so every media
 * width in the stylesheets must be it (max-width) or one above it (min-width).
 */
describe('layout breakpoint', () => {
  it('every CSS media width is the MOBILE_MAX_PX boundary', () => {
    const allowed = new Set([`max-width: ${MOBILE_MAX_PX}px`, `min-width: ${MOBILE_MAX_PX + 1}px`])
    const bad: string[] = []
    for (const f of readdirSync(__dirname).filter((n) => n.endsWith('.css'))) {
      for (const m of readFileSync(join(__dirname, f), 'utf8').matchAll(
        /\((?:max|min)-width:\s*\d+px\)/g,
      )) {
        if (!allowed.has(m[0].slice(1, -1))) bad.push(`${f}: ${m[0]}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('useIsMobile matches the same width', () => {
    expect(MOBILE_QUERY).toBe(`screen and (max-width: ${MOBILE_MAX_PX}px)`)
  })
})
