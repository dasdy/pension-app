import { useEffect, type RefObject } from 'react'

/**
 * Marks a horizontal scroller with `data-more-start` / `data-more-end` while content is hidden past
 * that edge, so the `.scroll-fade` CSS fades only the clipped side(s). A chip cut off at the edge
 * then reads as "more this way" instead of a truncated label.
 *
 * Writes the attributes directly on the element (React doesn't own them), so scrolling never
 * re-renders. Re-checks on scroll and whenever the strip or a child resizes (a language switch
 * changes chip widths).
 */
export function useScrollEdges(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const max = el.scrollWidth - el.clientWidth
      el.toggleAttribute('data-more-start', el.scrollLeft > 1)
      el.toggleAttribute('data-more-end', el.scrollLeft < max - 1)
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    for (const child of Array.from(el.children)) ro.observe(child)
    return () => {
      el.removeEventListener('scroll', update)
      ro.disconnect()
    }
  }, [ref])
}
