/**
 * Renders a trusted glossary-HTML string (produced by `gl()` in `lib/glossary.ts`)
 * as inline markup. The string counterpart of `<GlossaryLink>`: use this when the
 * label lives in a data module (country profiles, `info` blurbs) that must stay
 * React-free, while still rendering the same `.glossary-link` term buttons whose
 * clicks `GlossaryPopoverHost` turns into definition popovers.
 *
 * The HTML is author-controlled (never user input), so `dangerouslySetInnerHTML`
 * is safe here.
 */
export function GlossaryHtml({ html, className }: { html: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
