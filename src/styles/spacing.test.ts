import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Radii and gaps come from the scales in tokens.css (handoff 05 § Tokens), so the 10 radii and
 * 14 gaps the critique counted can't creep back.
 */
const STYLES = join(__dirname)
const sheets = readdirSync(STYLES).filter((f) => f.endsWith('.css') && f !== 'tokens.css')

function offenders(pattern: RegExp, allowed: RegExp): string[] {
  const out: string[] = []
  for (const f of sheets) {
    readFileSync(join(STYLES, f), 'utf8')
      .split('\n')
      .forEach((line, i) => {
        const m = line.match(pattern)
        if (!m) return
        const bad = m[1].split(/\s+/).filter((v) => !allowed.test(v))
        if (bad.length) out.push(`${f}:${i + 1}  ${line.trim()}`)
      })
  }
  return out
}

const tokens = readFileSync(join(STYLES, 'tokens.css'), 'utf8')
const defined = (prefix: string) =>
  new Set([...tokens.matchAll(new RegExp(`(--${prefix}-[\\w-]+):`, 'g'))].map((m) => m[1]))

describe('radius and spacing scales', () => {
  it('border-radius uses var(--r-*), var(--rail-w), 50% or 0', () => {
    expect(
      offenders(/border-radius:\s*([^;]+);/, /^(var\(--r-[\w-]+\)|var\(--rail-w\)|50%|0)$/),
    ).toEqual([])
  })

  it('gap uses var(--space-*) or 0', () => {
    expect(offenders(/\b(?:row-|column-)?gap:\s*([^;]+);/, /^(var\(--space-[\w-]+\)|0)$/)).toEqual(
      [],
    )
  })

  it('every --r-* and --space-* in use is defined in tokens.css', () => {
    const known = new Set([...defined('r'), ...defined('space')])
    const used = new Set<string>()
    for (const f of sheets)
      for (const m of readFileSync(join(STYLES, f), 'utf8').matchAll(
        /var\((--(?:r|space)-[\w-]+)\)/g,
      ))
        used.add(m[1])
    expect([...used].filter((u) => !known.has(u))).toEqual([])
  })
})
