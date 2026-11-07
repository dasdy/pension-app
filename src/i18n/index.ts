import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './locales/en'

/**
 * i18next setup. English catalogs are bundled statically and double as the
 * fallback; Ukrainian loads lazily (separate chunk) the first time it is
 * activated. The active language lives in the app store (`uiLanguage`); the
 * store's `setUiLanguage` calls `activateLanguage` here.
 *
 * `src/lib` must never import this module (ESLint-enforced): lib code returns
 * keys / `MsgDescriptor`s and components resolve them with `t()`.
 */

export const UI_LANGUAGES = ['en', 'uk'] as const
export type UiLanguage = (typeof UI_LANGUAGES)[number]
export const DEFAULT_UI_LANGUAGE: UiLanguage = 'en'

export function isUiLanguage(v: unknown): v is UiLanguage {
  return UI_LANGUAGES.includes(v as UiLanguage)
}

void i18n.use(initReactI18next).init({
  resources: { en },
  lng: DEFAULT_UI_LANGUAGE,
  fallbackLng: DEFAULT_UI_LANGUAGE,
  ns: Object.keys(en),
  defaultNS: 'common',
  // Resources are in memory, so init completes synchronously.
  initAsync: false,
  // React escapes text nodes; glossary-HTML strings are author-controlled.
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
  // A key missing from the English catalog (the fallback) is a bug: fail loudly
  // in dev/test (incl. the e2e dev server); production falls back to the key.
  saveMissing: import.meta.env.DEV,
  missingKeyHandler: (_lngs, ns, key) => {
    throw new Error(`Missing i18n key "${ns}:${key}"`)
  },
})

let ukLoad: Promise<void> | null = null

function loadUk(): Promise<void> {
  ukLoad ??= import('./locales/uk')
    .then(({ uk }) => {
      for (const [ns, resources] of Object.entries(uk)) {
        i18n.addResourceBundle('uk', ns, resources, true, true)
      }
    })
    .catch((err: unknown) => {
      ukLoad = null // allow a retry on the next switch
      throw err
    })
  return ukLoad
}

/** The language i18next is actually rendering (lags `uiLanguage` while a switch loads). */
export function renderedLanguage(): UiLanguage {
  return isUiLanguage(i18n.language) ? i18n.language : DEFAULT_UI_LANGUAGE
}

/** Fetch the language's catalogs if they aren't bundled/loaded yet. */
export function loadLanguage(lang: UiLanguage): Promise<void> {
  return lang === 'uk' ? loadUk() : Promise.resolve()
}

/** Load the language's catalogs if needed, switch i18next, and sync `<html lang>`. */
export async function activateLanguage(lang: UiLanguage): Promise<void> {
  await loadLanguage(lang)
  await i18n.changeLanguage(lang)
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}

export default i18n
