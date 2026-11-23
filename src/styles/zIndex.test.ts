import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Stacking goes through the `--z-*` scale in tokens.css, never a raw number, so layers can't
 * drift into an ad-hoc 28/30/35/61 ladder again (handoff 05 § Tokens).
 */
const SRC = join(__dirname, '..')

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(join(SRC, dir), { recursive: true, encoding: 'utf8' })
    .filter((f) => ext.test(f) && !/\.test\.tsx?$/.test(f))
    .map((f) => join(dir, f))
}

function offenders(relFiles: string[], pattern: RegExp): string[] {
  const out: string[] = []
  for (const rel of relFiles) {
    readFileSync(join(SRC, rel), 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (pattern.test(line)) out.push(`${rel}:${i + 1}  ${line.trim()}`)
      })
  }
  return out
}

function zScale(): Map<string, number> {
  const css = readFileSync(join(SRC, 'styles/tokens.css'), 'utf8')
  return new Map([...css.matchAll(/(--z-[\w-]+):\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]))
}

describe('z-index scale', () => {
  it('CSS uses only var(--z-*) for z-index', () => {
    const css = files('styles', /\.css$/).filter((f) => !f.endsWith('tokens.css'))
    expect(offenders(css, /z-index:(?!\s*var\(--z-)/)).toEqual([])
  })

  it('components and views use only var(--z-*) for zIndex', () => {
    const code = [...files('components', /\.tsx?$/), ...files('views', /\.tsx?$/)]
    expect(offenders(code, /zIndex[=:](?!\s*\{?\s*['"]var\(--z-)/)).toEqual([])
  })

  it('every var(--z-*) in use is defined in tokens.css', () => {
    const defined = zScale()
    const used = new Set<string>()
    for (const f of [
      ...files('styles', /\.css$/),
      ...files('components', /\.tsx?$/),
      ...files('views', /\.tsx?$/),
    ]) {
      for (const m of readFileSync(join(SRC, f), 'utf8').matchAll(/var\((--z-[\w-]+)\)/g)) {
        used.add(m[1])
      }
    }
    expect([...used].filter((u) => !defined.has(u))).toEqual([])
  })

  it('the mobile chrome stacks nav < app bar < scrim < sheet < skip link', () => {
    const z = zScale()
    const order = ['--z-raised', '--z-sticky', '--z-appbar', '--z-scrim', '--z-sheet', '--z-skip']
    const values = order.map((k) => z.get(k))
    expect(values.every((v) => v !== undefined)).toBe(true)
    expect([...values].sort((a, b) => a! - b!)).toEqual(values)
    expect(new Set(values).size).toBe(values.length)
  })
})
