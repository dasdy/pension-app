/** True when the user has requested reduced motion at the OS level. */
export function prefersReducedMotion(): boolean {
  return globalThis.window?.matchMedia('(prefers-reduced-motion: reduce)').matches === true
}
