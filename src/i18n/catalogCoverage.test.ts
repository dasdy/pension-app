import { describe, expect, it } from 'vitest'
import { INFO } from '../lib/info'
import i18n from './index'

/**
 * Data modules in `src/lib` reference catalog keys as plain strings, which the
 * typed `t()` can't check at compile time. These tests resolve every such key
 * against the English (fallback) catalog so a typo or missing entry fails CI.
 */
const exists = (key: string) => i18n.exists(key, { lng: 'en' })

describe('catalog coverage for lib-referenced keys', () => {
  it('every INFO blurb has a title and body, plus linkText when it links out', () => {
    for (const [name, ref] of Object.entries(INFO)) {
      expect(exists(`${ref.key}.title`), `${name}.title`).toBe(true)
      expect(exists(`${ref.key}.body`), `${name}.body`).toBe(true)
      if ('link' in ref) expect(exists(`${ref.key}.linkText`), `${name}.linkText`).toBe(true)
    }
  })
})
