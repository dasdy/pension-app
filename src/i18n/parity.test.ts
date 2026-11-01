import { describe, expect, it } from 'vitest'
import { en } from './locales/en'
import { uk } from './locales/uk'

/**
 * en ↔ uk catalog parity. Every namespace not listed in `PENDING_NAMESPACES` must
 * have the same key tree in both languages (missing and extra keys both fail),
 * with each language's own CLDR plural suffixes (en: one/other; uk:
 * one/few/many/other) and the same `{{var}}` interpolation variables.
 *
 * Shrinking `PENDING_NAMESPACES` is part of each translation phase's definition
 * of done (docs/plans/i18n-uk.md); once empty, delete it so any mismatch fails.
 * A pending namespace may already be partially translated: its uk keys must then
 * be a subset of en's, with the same plural forms and variables.
 */
const PENDING_NAMESPACES: readonly string[] = ['charts', 'info', 'glossary', 'countries', 'faq']

type Catalog = Record<string, unknown>

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/

/** Leaves a uk catalog may add without an en counterpart (glossary link overrides). */
const OPTIONAL_UK_LEAF: Record<string, RegExp> = { glossary: /\.href$/ }

function flatten(obj: Catalog, prefix = ''): Map<string, string> {
  const out = new Map<string, string>()
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k
    if (typeof v === 'string') out.set(path, v)
    else if (v && typeof v === 'object') {
      for (const [p, s] of flatten(v as Catalog, path)) out.set(p, s)
    } else throw new Error(`Non-string leaf at ${path}`)
  }
  return out
}

/** base key → plural categories present (empty set = not a plural key). */
function groupPlurals(flat: Map<string, string>): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>()
  for (const key of flat.keys()) {
    const m = PLURAL_SUFFIX.exec(key)
    const base = m ? key.slice(0, m.index) : key
    const set = out.get(base) ?? new Set<string>()
    if (m) set.add(m[1])
    out.set(base, set)
  }
  return out
}

/** Interpolation variable names, ignoring `{{gl:…}}` glossary placeholders (their custom text is translated). */
function vars(s: string): string[] {
  return [...s.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)]
    .map((m) => m[1].split(',')[0].trim())
    .filter((v) => !v.startsWith('gl:'))
    .sort()
}

function pluralCategories(lang: string): string[] {
  return new Intl.PluralRules(lang).resolvedOptions().pluralCategories.slice().sort()
}

const enNamespaces = Object.keys(en)
const ukCatalogs: Record<string, Catalog | undefined> = uk
const enCatalogs = en as Record<string, Catalog>

describe('i18n catalog parity (en ↔ uk)', () => {
  it('PENDING_NAMESPACES only names real en namespaces', () => {
    for (const ns of PENDING_NAMESPACES) expect(enNamespaces).toContain(ns)
  })

  it('uk has no namespace that en lacks', () => {
    for (const ns of Object.keys(uk)) expect(enNamespaces).toContain(ns)
  })

  for (const ns of enNamespaces) {
    const pending = PENDING_NAMESPACES.includes(ns)
    if (pending && !ukCatalogs[ns]) continue
    describe(pending ? `${ns} (partial)` : ns, () => {
      const enFlat = flatten(enCatalogs[ns])
      const ukCatalog = ukCatalogs[ns]

      it('exists in uk', () => {
        expect(
          ukCatalog,
          `uk/${ns}.json missing — translate it or add to PENDING_NAMESPACES`,
        ).toBeDefined()
      })
      if (!ukCatalog) return
      const optional = OPTIONAL_UK_LEAF[ns]
      const ukFlat = new Map([...flatten(ukCatalog)].filter(([key]) => !optional?.test(key)))
      const enGroups = groupPlurals(enFlat)
      const ukGroups = groupPlurals(ukFlat)

      it(pending ? 'only has keys en has' : 'has identical key trees', () => {
        const ukKeys = [...ukGroups.keys()].sort()
        if (pending) expect(ukKeys.filter((k) => !enGroups.has(k))).toEqual([])
        else expect(ukKeys).toEqual([...enGroups.keys()].sort())
      })

      it('uses each language’s full plural forms', () => {
        for (const [base, cats] of enGroups) {
          if (cats.size === 0 || (pending && !ukGroups.has(base))) continue
          expect([...cats].sort(), `en ${ns}:${base}`).toEqual(pluralCategories('en'))
          expect([...(ukGroups.get(base) ?? [])].sort(), `uk ${ns}:${base}`).toEqual(
            pluralCategories('uk'),
          )
        }
      })

      it('keeps the same interpolation variables and no empty strings', () => {
        for (const [key, ukValue] of ukFlat) {
          expect(ukValue.trim(), `uk ${ns}:${key} is empty`).not.toBe('')
          const m = PLURAL_SUFFIX.exec(key)
          const enKey = m ? `${key.slice(0, m.index)}_other` : key
          const enValue = enFlat.get(enKey)
          if (enValue === undefined) continue // reported by the key-tree check
          expect(vars(ukValue), `uk ${ns}:${key}`).toEqual(vars(enValue))
        }
      })
    })
  }
})
