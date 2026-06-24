import { useCallback, useState, type ReactNode } from 'react'
import type { GlossaryTerm } from '../lib/glossary'
import { GlossaryOpenContext, type GlossaryActive } from '../context/glossaryOpen'

export function GlossaryOpenProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<GlossaryActive | null>(null)
  const toggle = useCallback((term: GlossaryTerm, anchor: HTMLElement) => {
    setActive((cur) => (cur?.anchor === anchor ? null : { term, anchor }))
  }, [])
  const close = useCallback(() => setActive(null), [])
  return (
    <GlossaryOpenContext.Provider value={{ active, toggle, close }}>
      {children}
    </GlossaryOpenContext.Provider>
  )
}
