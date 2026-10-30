/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { GLOSSARY, type GlossaryTerm } from './glossary'

/**
 * Guards against glossary terms defined in `glossary.ts` but never linked. Terms
 * are consumed through THREE access patterns — listed here in one place so that
 * "find the unused ones" is a single `npm test`, not a fragile multi-grep:
 *
 *   gl('term') | gl("term")   → the `gl()` HTML-string helper (country notes)
 *   {{gl:term}} | {{gl:term|…}} → placeholders in the en i18n catalogs (info, countries, …)
 *   term="term" | term='term' → the <GlossaryLink> JSX component
 *   Gloss: 'term'             → the statePension*Gloss CountryProfile fields
 *   nameGloss: 'term'         → the ProductDef.nameGloss field (Assumptions product list)
 *
 * The patterns are deliberately precise (not a broad `'term'` scan) so coincidental
 * substrings — a `key: 'reta'` mode key, a `svb.nl` / `pfu.gov.ua` URL — don't
 * count as usage. If you add a new way to reference a term, add its pattern here.
 */
const USAGE_PATTERNS: RegExp[] = [
  /\bgl\(\s*['"]([a-zA-Z0-9]+)['"]/g,
  /\{\{gl:([a-zA-Z0-9]+)[|}]/g,
  /\bterm=['"]([a-zA-Z0-9]+)['"]/g,
  /Gloss:\s*['"]([a-zA-Z0-9]+)['"]/g,
  /nameGloss:\s*['"]([a-zA-Z0-9]+)['"]/g,
]

const SRC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..')

function sourceFiles(): string[] {
  return readdirSync(SRC_DIR, { recursive: true })
    .map((p) => String(p))
    .filter((p) => /\.tsx?$/.test(p) || /i18n\/locales\/en\/.*\.json$/.test(p))
    .filter((p) => !p.endsWith('.test.ts') && !p.endsWith('.test.tsx'))
    .filter((p) => !p.endsWith('glossary.ts') && !p.endsWith('glossary.json')) // skip the definitions themselves
    .map((p) => join(SRC_DIR, p))
}

function collectReferencedTerms(): Set<string> {
  const used = new Set<string>()
  for (const file of sourceFiles()) {
    const text = readFileSync(file, 'utf8')
    for (const pattern of USAGE_PATTERNS) {
      for (const match of text.matchAll(pattern)) used.add(match[1])
    }
  }
  return used
}

describe('glossary term usage', () => {
  it('has no defined-but-unreferenced terms', () => {
    const used = collectReferencedTerms()
    const unused = (Object.keys(GLOSSARY) as GlossaryTerm[]).filter((t) => !used.has(t))
    expect(
      unused,
      `Unused glossary terms — link them with gl()/GlossaryLink/*Gloss, or remove from GLOSSARY:\n  ${unused.join('\n  ')}`,
    ).toEqual([])
  })
})
