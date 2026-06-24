import { createContext } from 'react'
import type { GlossaryTerm } from '../lib/glossary'

export interface GlossaryActive {
  term: GlossaryTerm
  anchor: HTMLElement
}

export interface GlossaryOpenContextValue {
  active: GlossaryActive | null
  toggle: (term: GlossaryTerm, anchor: HTMLElement) => void
  close: () => void
}

export const GlossaryOpenContext = createContext<GlossaryOpenContextValue | null>(null)
