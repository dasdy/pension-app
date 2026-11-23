import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * WCAG-driven text floor: no UI text below 12px, and that includes chart annotations
 * (decision from the 2026-11-22 critique, handoff 03). Use `var(--fs-min)` in CSS and
 * `FS_MIN` (chartOptions/_shared.ts) in charts.
 */
const MIN_PX = 12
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
        for (const m of line.matchAll(pattern)) {
          const px = Number(m[1])
          if (px < MIN_PX) out.push(`${rel}:${i + 1}  ${m[0].trim()}`)
        }
      })
  }
  return out
}

describe('12px text floor', () => {
  it('CSS declares no font-size below 12px', () => {
    const css = files('styles', /\.css$/)
    expect(offenders(css, /font(?:-size)?:[^;]*?(\d+(?:\.\d+)?)px/g)).toEqual([])
  })

  it('CSS font sizes and weights come from the type scale (tokens.css)', () => {
    // Handoff 11 step 2: one scale instead of 15 ad-hoc sizes. Only tokens.css holds raw values.
    const css = files('styles', /\.css$/).filter((f) => !f.endsWith('tokens.css'))
    const stray: string[] = []
    for (const rel of css) {
      readFileSync(join(SRC, rel), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          const size = /font-size:\s*([^;]+);/.exec(line)
          if (size && !/^(var\(--fs-[a-z0-9-]+\)|inherit|[\d.]+em)$/.test(size[1].trim()))
            stray.push(`${rel}:${i + 1}  ${line.trim()}`)
          // `100 900` is the weight range of an @font-face, not a text weight.
          const weight = /font-weight:\s*([^;]+);/.exec(line)
          if (weight && !/^(var\(--fw-[a-z]+\)|inherit|100 900)$/.test(weight[1].trim()))
            stray.push(`${rel}:${i + 1}  ${line.trim()}`)
        })
    }
    expect(stray).toEqual([])
  })

  it('components and views set no fontSize below 12', () => {
    const code = [...files('components', /\.tsx?$/), ...files('views', /\.tsx?$/)]
    expect(offenders(code, /fontSize[=:]\s*\{?\s*(\d+(?:\.\d+)?)/g)).toEqual([])
  })
})
