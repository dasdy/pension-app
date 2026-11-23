import { useEffect, useState, type RefObject } from 'react'

/**
 * The content-box width of `ref`'s element in CSS px, kept current by a ResizeObserver.
 * `null` until the first measurement (the element hasn't laid out yet).
 */
export function useElementWidth(ref: RefObject<HTMLElement | null>): number | null {
  const [width, setWidth] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setWidth(Math.round(el.getBoundingClientRect().width))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return width
}
