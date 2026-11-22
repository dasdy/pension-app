import { describe, expect, it } from 'vitest'
import { COUNTRIES } from './countries'
import { AA_TEXT, accentHeader, accentInk, contrastRatio, darken } from './contrast'

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
    expect(contrastRatio('#6b8e4e', '#ffffff')).toBeCloseTo(3.75, 2)
    expect(contrastRatio('#d9a441', '#ffffff')).toBeCloseTo(2.25, 2)
  })
})

describe('darken', () => {
  it('scales channels toward black', () => {
    expect(darken('#c8553d', 0)).toBe('#c8553d')
    expect(darken('#ffffff', 0.5)).toBe('#808080')
  })
})

describe('accentHeader', () => {
  it('keeps accents that already pass with white text', () => {
    expect(accentHeader('#4a6b8a')).toEqual({ background: '#4a6b8a', color: '#ffffff' })
  })

  it('switches amber to dark ink text', () => {
    expect(accentHeader('#d9a441')).toEqual({ background: '#d9a441', color: '#1f1d1a' })
  })

  it('darkens sage and terracotta until white text passes', () => {
    expect(accentHeader('#6b8e4e').color).toBe('#ffffff')
    expect(accentHeader('#6b8e4e').background).not.toBe('#6b8e4e')
    expect(accentHeader('#c8553d').background).not.toBe('#c8553d')
  })

  it('gives every product accent in every country AA text', () => {
    for (const c of COUNTRIES) {
      for (const p of c.products) {
        const { background, color } = accentHeader(p.accent)
        expect(
          contrastRatio(background, color),
          `${c.id}/${p.key} ${p.accent}`,
        ).toBeGreaterThanOrEqual(AA_TEXT)
      }
    }
  })
})

describe('accentInk', () => {
  it('returns AA text colours for every product accent on white', () => {
    for (const c of COUNTRIES) {
      for (const p of c.products) {
        expect(contrastRatio(accentInk(p.accent), '#ffffff')).toBeGreaterThanOrEqual(AA_TEXT)
      }
    }
  })

  it('leaves a colour that already passes unchanged', () => {
    expect(accentInk('#4a6b8a')).toBe('#4a6b8a')
  })
})
