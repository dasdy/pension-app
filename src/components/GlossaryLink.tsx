import type { ReactNode } from 'react'
import { GLOSSARY, type GlossaryTerm } from '../lib/glossary'

interface GlossaryLinkProps {
  term: GlossaryTerm
  children?: ReactNode
}

/** Glossary link for JSX (Assumptions page, chart footnotes). */
export function GlossaryLink({ term, children }: GlossaryLinkProps) {
  const entry = GLOSSARY[term]
  if (!entry.href) {
    return (
      <span className="glossary-link" title={entry.title}>
        {children ?? entry.label}
      </span>
    )
  }
  return (
    <a
      className="glossary-link"
      href={entry.href}
      target="_blank"
      rel="noopener noreferrer"
      title={entry.title}
    >
      {children ?? entry.label}
    </a>
  )
}
