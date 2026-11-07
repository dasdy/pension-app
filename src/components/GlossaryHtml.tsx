import { useTranslation } from 'react-i18next'
import { expandGlossary } from '../i18n/glossaryHtml'

/**
 * Renders a trusted glossary-HTML string (a catalog string or lib-built HTML
 * containing `{{gl:term}}` placeholders) as inline markup. The string
 * counterpart of `<GlossaryLink>`: placeholders expand to the same
 * `.glossary-link` term buttons whose clicks `GlossaryPopoverHost` turns into
 * definition popovers. Subscribes to the i18n language so default term labels
 * re-render on a switch.
 *
 * The HTML is author-controlled (never user input), so `dangerouslySetInnerHTML`
 * is safe here.
 */
export function GlossaryHtml({ html, className }: { html: string; className?: string }) {
  useTranslation()
  return <span className={className} dangerouslySetInnerHTML={{ __html: expandGlossary(html) }} />
}
