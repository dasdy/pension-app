import { useContext } from 'react'
import { GlossaryOpenContext } from '../context/glossaryOpen'

export function useGlossaryOpen() {
  const ctx = useContext(GlossaryOpenContext)
  if (!ctx) {
    throw new Error('useGlossaryOpen must be used within GlossaryOpenProvider')
  }
  return ctx
}
