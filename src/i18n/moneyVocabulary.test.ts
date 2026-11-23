import { describe, expect, it } from 'vitest'
import { en } from './locales/en'
import { uk } from './locales/uk'

/**
 * The money toggle reads "Today's Kč / Future Kč", so copy that refers to it says
 * "today's money" / "future money" (uk: сьогоднішні / майбутні гроші). The old
 * "Real toggle", "nominal mode" and «Реальні» names described a control that
 * doesn't exist on screen. "Nominal" stays valid for *rates* ("nominal return").
 */
const STALE: Record<'en' | 'uk', RegExp> = {
  en: /\b(real|nominal)(<\/strong>|")?[ -](mode|toggle)\b|\breal\/nominal toggle\b/i,
  uk: /«(Реальні|Номінальні|Сьогоднішні|Майбутні)»|(реальн|номінальн)\S* режим|режим\S* (реальн|номінальн)/i,
}

function* leaves(obj: unknown, path = ''): Generator<[string, string]> {
  if (typeof obj === 'string') yield [path, obj]
  else if (obj && typeof obj === 'object')
    for (const [k, v] of Object.entries(obj)) yield* leaves(v, path ? `${path}.${k}` : k)
}

describe('money toggle vocabulary', () => {
  for (const [lang, catalogs] of [
    ['en', en],
    ['uk', uk],
  ] as const) {
    it(`${lang} copy names the toggle by its on-screen labels`, () => {
      const stale = [...leaves(catalogs)].filter(([, s]) => STALE[lang].test(s)).map(([p]) => p)
      expect(stale).toEqual([])
    })
  }
})
