import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../lib/countries'
import { DATA_SOURCES_BY_COUNTRY, GENERAL_DATA_SOURCES } from '../lib/countries/dataSources'
import type { CountryProfile } from '../lib/countries/types'
import { INFO, type InfoRef } from '../lib/info'
import { LONGEVITY_MODE_LABELS } from '../lib/longevity'
import { GLOSSARY } from '../lib/glossary'
import { CRISIS_PRESETS } from '../lib/monteCarlo'
import type { MsgDescriptor } from '../lib/msg'
import { WITHDRAWAL_MODE_LABELS, WITHDRAWAL_STRATEGY_LABELS } from '../lib/withdrawalStrategy'
import i18n from './index'
import { en } from './locales/en'
import { uk } from './locales/uk'

/**
 * Data modules in `src/lib` reference catalog keys as plain strings, which the
 * typed `t()` can't check at compile time. These tests resolve every such key
 * against the English (fallback) catalog so a typo or missing entry fails CI, and
 * flag catalog entries no profile references any more (orphans).
 */
const exists = (key: string) => i18n.exists(key, { lng: 'en' })

/** Revenue levels that exercise every band of the revenue-dependent contractor notes. */
const GROSS_PROBES = [0, 1_000, 5_000, 10_000, 20_000, 30_000, 100_000, 150_000, 200_000, 1e6]

function infoKeys(ref: InfoRef): string[] {
  const keys = [`${ref.key}.title`, `${ref.key}.body`]
  if (ref.link !== undefined) keys.push(`${ref.key}.linkText`)
  return keys
}

function descriptorKeys(d: MsgDescriptor): string[] {
  const nested = Object.values(d.params ?? {}).flatMap((v) =>
    typeof v === 'object' ? descriptorKeys(v) : [],
  )
  return [d.key, ...nested]
}

/** `*Key` fields in profiles that hold a product id, not a catalog key. */
const NON_CATALOG_KEY_FIELDS = new Set(['productKey'])

/**
 * Every catalog key a profile references, found generically so a new field is
 * covered without listing it here: any `*Key` string field, any `info*` field
 * (an `InfoRef`), and `breakdownNote` (a descriptor, or a function of revenue
 * probed across `GROSS_PROBES`).
 */
function profileKeys(node: unknown, field = ''): string[] {
  if (typeof node === 'string') {
    return field.endsWith('Key') && !NON_CATALOG_KEY_FIELDS.has(field) ? [node] : []
  }
  if (field === 'breakdownNote') {
    const notes =
      typeof node === 'function'
        ? GROSS_PROBES.map(node as (gross: number) => MsgDescriptor)
        : [node as MsgDescriptor]
    return notes.flatMap(descriptorKeys)
  }
  if (!node || typeof node !== 'object') return []
  if (/^info[A-Z]?/.test(field)) return infoKeys(node as InfoRef)
  return Object.entries(node).flatMap(([k, v]) => profileKeys(v, Array.isArray(node) ? field : k))
}

function countryKeys(c: CountryProfile): string[] {
  return profileKeys(c)
}

function leafKeys(ns: string, obj: unknown, prefix = ''): string[] {
  if (typeof obj === 'string') return [`${ns}:${prefix}`]
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    leafKeys(ns, v, prefix ? `${prefix}.${k}` : k),
  )
}

describe('catalog coverage for lib-referenced keys', () => {
  it('every INFO blurb has a title and body, plus linkText when it links out', () => {
    for (const [name, ref] of Object.entries(INFO)) {
      for (const key of infoKeys(ref)) expect(exists(key), `${name}: ${key}`).toBe(true)
    }
  })

  it('every label-key map and crisis preset resolves', () => {
    const keys = [
      ...Object.values(LONGEVITY_MODE_LABELS),
      ...Object.values(WITHDRAWAL_MODE_LABELS),
      ...Object.values(WITHDRAWAL_STRATEGY_LABELS),
      ...Object.values(CRISIS_PRESETS).flatMap((p) => [p.labelKey, p.summaryKey]),
    ]
    for (const key of keys) expect(exists(key), key).toBe(true)
  })

  const countryRefs = new Set(COUNTRIES.flatMap(countryKeys))

  it('every country-profile key exists in the en catalog', () => {
    for (const key of countryRefs) expect(exists(key), key).toBe(true)
  })

  it('the countries catalog has no orphaned entries', () => {
    const orphans = leafKeys('countries', en.countries).filter((k) => !countryRefs.has(k))
    expect(orphans).toEqual([])
  })

  const sourceRefs = new Set(
    [GENERAL_DATA_SOURCES, ...Object.values(DATA_SOURCES_BY_COUNTRY)].flatMap((cats) =>
      cats.flatMap((cat) => [cat.titleKey, ...cat.sources.flatMap((s) => s.noteKey ?? [])]),
    ),
  )

  it('every data-source title/note key exists in the en catalog', () => {
    for (const key of sourceRefs) expect(exists(key), key).toBe(true)
  })

  it('the faq sources catalog has no orphaned entries', () => {
    const orphans = leafKeys('faq', { sources: en.faq.sources }).filter((k) => !sourceRefs.has(k))
    expect(orphans).toEqual([])
  })
})

function stringLeaves(obj: unknown, path: string): [string, string][] {
  if (typeof obj === 'string') return [[path, obj]]
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    stringLeaves(v, `${path}.${k}`),
  )
}

describe('glossary placeholders in catalogs', () => {
  // Deliberately looser than the expander's pattern, so a malformed term (which
  // the expander would leave as literal text) is caught too.
  const PLACEHOLDER_TERM = /\{\{gl:([^}|]*)/g

  it.each([
    ['en', en],
    ['uk', uk],
  ])('every {{gl:term}} in the %s catalogs names a glossary term', (_lang, catalogs) => {
    const unknown = stringLeaves(catalogs, '').flatMap(([path, text]) =>
      [...text.matchAll(PLACEHOLDER_TERM)]
        .map((m) => m[1])
        .filter((term) => !(term in GLOSSARY))
        .map((term) => `${path}: ${term}`),
    )
    expect(unknown).toEqual([])
  })
})
