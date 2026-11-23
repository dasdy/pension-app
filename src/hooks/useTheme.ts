import { useSyncExternalStore } from 'react'
import { useAppStore, type ThemePref } from '../store/useAppStore'

export type Theme = 'light' | 'dark'

const QUERY = '(prefers-color-scheme: dark)'

function systemTheme(): Theme {
  return typeof window !== 'undefined' && window.matchMedia(QUERY).matches ? 'dark' : 'light'
}

function subscribeSystem(onChange: () => void) {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

/** The theme a preference resolves to right now ("system" follows the OS). */
export function resolveTheme(pref: ThemePref): Theme {
  return pref === 'system' ? systemTheme() : pref
}

/** Writes the resolved theme to `<html data-theme>`, which switches the token set in tokens.css. */
export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme)
}

const PRINT = 'print'

function printing(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(PRINT).matches
}

function subscribePrint(onChange: () => void) {
  const mq = window.matchMedia(PRINT)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

/**
 * The resolved colour theme; re-renders when the preference or the OS setting changes. Printing
 * always resolves to light, so a dark-theme user prints dark ink (and light charts) on paper.
 */
export function useResolvedTheme(): Theme {
  const pref = useAppStore((s) => s.theme)
  const system = useSyncExternalStore(subscribeSystem, systemTheme, () => 'light' as const)
  const isPrinting = useSyncExternalStore(subscribePrint, printing, () => false)
  if (isPrinting) return 'light'
  return pref === 'system' ? system : pref
}
