import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../i18n/msg'
import type { GlossaryTerm } from '../lib/glossary'
import { useGlossaryOpen } from '../hooks/useGlossaryOpen'

interface GlossaryLinkProps {
  term: GlossaryTerm
  children?: ReactNode
}

/**
 * Glossary term for JSX (Assumptions page, chart footnotes). Clicks are handled
 * by `GlossaryPopoverHost` via capture-phase delegation (same as `{{gl:…}}` markup).
 */
export function GlossaryLink({ term, children }: GlossaryLinkProps) {
  const { t } = useTranslation()
  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const { active } = useGlossaryOpen()
  const expanded = active?.anchor === button

  return (
    <button
      ref={setButton}
      type="button"
      className="glossary-link"
      data-glossary-term={term}
      aria-haspopup="dialog"
      aria-expanded={expanded}
    >
      {children ?? tMsg(t, `glossary:${term}.label`)}
    </button>
  )
}
