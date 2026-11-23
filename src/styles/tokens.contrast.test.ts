import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AA_TEXT, contrastRatio } from '../lib/contrast'

const CSS = readFileSync(join(__dirname, 'tokens.css'), 'utf8')
const DARK_AT = CSS.indexOf("[data-theme='dark']")

/** Plain `--name: #rrggbb;` declarations (aliases and rgba values are skipped). */
function hexTokens(css: string): Record<string, string> {
  return Object.fromEntries(
    [...css.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]),
  )
}

/** Light tokens, and the dark set (light values overridden by the `[data-theme='dark']` block). */
const THEMES = {
  light: hexTokens(CSS.slice(0, DARK_AT)),
  dark: { ...hexTokens(CSS.slice(0, DARK_AT)), ...hexTokens(CSS.slice(DARK_AT)) },
}

it('tokens.css defines a dark theme that overrides the surfaces and inks', () => {
  expect(DARK_AT).toBeGreaterThan(0)
  for (const k of ['bg', 'bg-2', 'paper', 'ink', 'ink-2', 'muted', 'hair'])
    expect(THEMES.dark[k], k).not.toBe(THEMES.light[k])
})

describe.each(Object.entries(THEMES))('text-safe colour tokens (%s)', (_theme, t) => {
  const surfaces = ['bg', 'bg-2', 'paper'] as const
  const inks = Object.keys(t).filter((k) => k.endsWith('-ink'))

  it('defines the ink variants', () => {
    expect(inks).toEqual(
      expect.arrayContaining(['sage-ink', 'terracotta-ink', 'blue-ink', 'amber-ink', 'risk-ink']),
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
