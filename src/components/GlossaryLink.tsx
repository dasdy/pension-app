import type { ReactNode } from 'react'
import { GLOSSARY, type GlossaryTerm } from '../lib/glossary'

interface GlossaryLinkProps {
  term: GlossaryTerm
  children?: ReactNode
}

/**
 * Glossary term for JSX (Assumptions page, chart footnotes). Renders an inline
 * `<button data-glossary-term>` — clicks are handled by the singleton
 * `GlossaryPopoverHost` via event delegation, the same markup `gl()` emits for
 * React-free HTML strings. No `href`/`title` here: the definition and any
 * external link are looked up from `GLOSSARY` and shown in the popover.
 */
export function GlossaryLink({ term, children }: GlossaryLinkProps) {
  return (
    <button
      type="button"
      className="glossary-link"
      data-glossary-term={term}
      aria-haspopup="dialog"
    >
      {children ?? GLOSSARY[term].label}
    </button>
  )
}
