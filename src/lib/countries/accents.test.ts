import { describe, expect, it } from 'vitest'
import { COUNTRIES } from './index'

// Product accents colour the donut slices, stacked areas, Sankey nodes and product headers. Two
// products sharing one accent can't be told apart in any of them.
describe('product accents', () => {
  for (const country of COUNTRIES) {
    it(`${country.id}: every product has its own accent`, () => {
      const byAccent = new Map<string, string[]>()
      for (const p of country.products) {
        const k = p.accent.toLowerCase()
        byAccent.set(k, [...(byAccent.get(k) ?? []), p.key])
      }
      const dupes = [...byAccent.entries()].filter(([, keys]) => keys.length > 1)
      expect(dupes).toEqual([])
    })
  }
})
