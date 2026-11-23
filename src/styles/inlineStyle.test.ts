import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Inline styles are for values that are data (bar widths, product accents, marker positions, a
 * measured gutter), not layout or type (handoff 05 § Inline styles: 211 sites in 2026-11, 21
 * after the move to classes). A ratchet: lower `MAX` when a site goes, never raise it for a static
 * style — add a class instead.
 */
const MAX = 21

const SRC = join(__dirname, '..')
const files = ['components', 'views'].flatMap((dir) =>
  readdirSync(join(SRC, dir), { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.tsx'))
    .map((f) => join(SRC, dir, f)),
)

describe('inline styles', () => {
  it(`at most ${MAX} style={{…}} sites in components and views`, () => {
    const count = files.reduce(
      (n, f) => n + (readFileSync(f, 'utf8').match(/style=\{\{/g) ?? []).length,
      0,
    )
    expect(count).toBeLessThanOrEqual(MAX)
  })

  it('no inline font sizes, margins or paddings', () => {
    const bad: string[] = []
    for (const f of files) {
      const src = readFileSync(f, 'utf8')
      // [^}]* spans lines, so multi-line style objects are checked too.
      for (const m of src.matchAll(
        /style=\{\{[^}]*\b(fontSize|margin\w*|padding\w*|lineHeight)\s*:/g,
      )) {
        const line = src.slice(0, m.index).split('\n').length
        bad.push(`${f.slice(SRC.length + 1)}:${line} ${m[1]}`)
      }
    }
    expect(bad).toEqual([])
  })
})
