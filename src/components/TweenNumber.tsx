import { useLayoutEffect, useRef, type HTMLAttributes } from 'react'
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion'

const DURATION_MS = 320

/**
 * A figure that counts to its new value (ease-out, ~320ms) and flashes once when an input changes
 * it, so the live recompute is visible. With `prefers-reduced-motion` it changes instantly and
 * doesn't flash. Handoff 12 § Motion.
 *
 * The text is written straight to the DOM (React renders no children here), so a tween costs no
 * re-renders, and the last frame always writes `format(value)` exactly.
 */
export function TweenNumber({
  value,
  format,
  className,
  ...rest
}: {
  value: number
  format: (n: number) => string
} & Omit<HTMLAttributes<HTMLSpanElement>, 'children'>) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(value)
  const formatRef = useRef(format)
  const text = format(value)

  useLayoutEffect(() => {
    formatRef.current = format
  })

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const from = shown.current
    const to = value
    const settle = () => {
      shown.current = to
      el.textContent = formatRef.current(to)
    }
    // First paint, an unchanged figure (a language switch reformats it), or a non-finite one.
    if (from === to || !Number.isFinite(from) || !Number.isFinite(to) || prefersReducedMotion()) {
      settle()
      return
    }
    el.classList.remove('value-changed')
    void el.offsetWidth // restart the flash animation
    el.classList.add('value-changed')
    const t0 = performance.now()
    let raf = requestAnimationFrame(function step(now) {
      const k = Math.min(1, (now - t0) / DURATION_MS)
      const eased = 1 - (1 - k) ** 3
      const v = from + (to - from) * eased
      shown.current = v
      el.textContent = formatRef.current(v)
      if (k < 1) raf = requestAnimationFrame(step)
      else settle()
    })
    return () => {
      cancelAnimationFrame(raf)
      // Interrupted mid-tween: the next tween starts from whatever is on screen.
    }
  }, [value, text])

  return (
    <span ref={ref} className={['tween-number', className].filter(Boolean).join(' ')} {...rest} />
  )
}
