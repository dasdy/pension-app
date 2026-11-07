import { GLOSSARY, type GlossaryTerm } from '../lib/glossary'
import i18n from './index'

/** `{{gl:term}}` or `{{gl:term|Custom text}}` inside a catalog string. */
const GL_PLACEHOLDER = /\{\{gl:(\w+)(?:\|([^}]*))?\}\}/g

/**
 * Inline glossary-term button. Its click is handled by the singleton
 * `GlossaryPopoverHost` (capture-phase delegation); only the term key travels
 * in the markup. `type="button"` keeps it from submitting the inputs form.
 */
export function glossaryButton(term: GlossaryTerm, label: string): string {
  return (
    `<button type="button" class="glossary-link" data-glossary-term="${term}" ` +
    `aria-haspopup="dialog">${label}</button>`
  )
}

/**
 * Build a `{{gl:term}}` / `{{gl:term|text}}` placeholder for glossary-HTML assembled
 * at render time from runtime text (e.g. a translated provider name). Catalog
 * strings write the placeholder literally instead.
 */
export function glPlaceholder(term: GlossaryTerm, text?: string): string {
  return text === undefined ? `{{gl:${term}}}` : `{{gl:${term}|${text}}}`
}

/**
 * Expand `{{gl:…}}` placeholders in a (translated) glossary-HTML string into
 * glossary buttons. Catalogs never hard-code the button markup. i18next leaves
 * these placeholders untouched (no matching interpolation var + the default
 * `skipOnVariables`), so expansion runs on the output of `t()`. Default labels
 * resolve in the current i18next language — callers re-render on language
 * change via `useTranslation()`.
 */
export function expandGlossary(html: string): string {
  return html.replace(GL_PLACEHOLDER, (match, term: string, text: string | undefined) => {
    if (!(term in GLOSSARY)) {
      if (import.meta.env.DEV) throw new Error(`Unknown glossary term in "${match}"`)
      return text ?? term
    }
    const key = term as GlossaryTerm
    return glossaryButton(key, text ?? i18n.t(`glossary:${key}.label`))
  })
}
