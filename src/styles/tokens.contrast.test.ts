import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AA_TEXT, contrastRatio } from '../lib/contrast'

/** Plain `--name: #rrggbb;` declarations from tokens.css (aliases and rgba values are skipped). */
function tokens(): Record<string, string> {
  const css = readFileSync(join(__dirname, 'tokens.css'), 'utf8')
  return Object.fromEntries(
    [...css.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]),
  )
}

describe('text-safe colour tokens', () => {
  const t = tokens()
  const surfaces = ['bg', 'bg-2', 'paper'] as const
  const inks = Object.keys(t).filter((k) => k.endsWith('-ink'))

  it('defines the ink variants', () => {
    expect(inks).toEqual(
      expect.arrayContaining(['sage-ink', 'terracotta-ink', 'blue-ink', 'amber-ink', 'warn-ink']),
    )
  })

  for (const ink of inks) {
    for (const surface of surfaces) {
      it(`--${ink} reaches AA on --${surface}`, () => {
        expect(contrastRatio(t[ink], t[surface])).toBeGreaterThanOrEqual(AA_TEXT)
      })
    }
  }

  for (const k of ['ink', 'ink-2', 'muted'] as const) {
    for (const surface of surfaces) {
      it(`--${k} reaches AA on --${surface}`, () => {
        expect(contrastRatio(t[k], t[surface])).toBeGreaterThanOrEqual(AA_TEXT)
      })
    }
  }
})
