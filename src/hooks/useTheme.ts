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

/** The resolved colour theme; re-renders when the preference or the OS setting changes. */
export function useResolvedTheme(): Theme {
  const pref = useAppStore((s) => s.theme)
  const system = useSyncExternalStore(subscribeSystem, systemTheme, () => 'light' as const)
  return pref === 'system' ? system : pref
}
