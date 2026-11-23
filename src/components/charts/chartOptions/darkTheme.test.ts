import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { chartColors } from './_shared'
import { chartColorsDark, recolorForDark } from './darkTheme'

describe('recolorForDark', () => {
  it('swaps light ink and rule colours in nested options, keeping accent fills', () => {
    const option = {
      series: [
        { lineStyle: { color: chartColors.ink }, itemStyle: { color: chartColors.sage } },
        { splitLine: { lineStyle: { color: chartColors.hair.toUpperCase() } } },
      ],
    }
    expect(recolorForDark(option)).toEqual({
      series: [
        { lineStyle: { color: chartColorsDark.ink }, itemStyle: { color: chartColors.sage } },
        { splitLine: { lineStyle: { color: chartColorsDark.hair } } },
      ],
    })
  })

  it('rewrites what a formatter returns, such as tooltip HTML', () => {
    const formatter = (v: number) => `<span style="color:${chartColors.muted}">${v}</span>`
    const dark = recolorForDark({ formatter }).formatter
    expect(dark(5)).toBe(`<span style="color:${chartColorsDark.muted}">5</span>`)
  })

  it('leaves class instances (gradients, graphics) untouched', () => {
    class Gradient {
      color = chartColors.ink
    }
    const g = new Gradient()
    expect(recolorForDark({ g }).g).toBe(g)
  })
})

describe('dark chart colours mirror tokens.css', () => {
  const css = readFileSync(join(__dirname, '../../../styles/tokens.css'), 'utf8')
  const dark = css.slice(css.indexOf("[data-theme='dark']"))
  const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(dark)?.[1]

  it.each([
    ['ink', chartColorsDark.ink],
    ['ink-2', chartColorsDark.ink2],
    ['muted', chartColorsDark.muted],
    ['hair', chartColorsDark.hair],
    ['hair-2', chartColorsDark.hair2],
    ['paper', chartColorsDark.paper],
    ['terracotta-ink', chartColorsDark.terracottaInk],
    ['amber-ink', chartColorsDark.amberInk],
  ])('--%s', (name, value) => {
    expect(token(name)?.toLowerCase()).toBe(value)
  })
})
