import { useEffect, useRef, useState, type RefObject } from 'react'
import { MOBILE_SECTIONS, sectionDomId } from './mobileSections'

/**
 * Sticky scrollspy chip strip under the app bar.
 *
 * Tapping a chip smooth-scrolls the canvas to that section; as the user scrolls,
 * the chip for the section currently under the top of the viewport is marked
 * `aria-current` and auto-centred within the strip. The active section is
 * derived from a rAF-throttled scroll listener on the canvas (`scrollRef`) — a
 * deterministic "last divider above the detection line" rule, which always has
 * an answer even when no divider is on screen.
 */
export function MobileSectionNav({ scrollRef }: { scrollRef: RefObject<HTMLDivElement | null> }) {
  const [active, setActive] = useState(MOBILE_SECTIONS[0].id)
  const stripRef = useRef<HTMLDivElement>(null)
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  // Track which section is current as the canvas scrolls.
  useEffect(() => {
    const root = scrollRef.current
    if (!root) return
    let raf = 0
    const update = () => {
      raf = 0
      const rootRect = root.getBoundingClientRect()
      // Detection line sits ~28% down from the top of the canvas viewport.
      const line = rootRect.top + root.clientHeight * 0.28
      let current = MOBILE_SECTIONS[0].id
      for (const s of MOBILE_SECTIONS) {
        const el = document.getElementById(sectionDomId(s.id))
        if (!el) continue
        if (el.getBoundingClientRect().top <= line) current = s.id
        else break
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    update()
    return () => {
      root.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [scrollRef])

  // Keep the active chip centred in the strip (without moving the page).
  useEffect(() => {
    const strip = stripRef.current
    const chip = chipRefs.current[active]
    if (!strip || !chip) return
    const target = chip.offsetLeft - strip.clientWidth / 2 + chip.clientWidth / 2
    strip.scrollTo({ left: target, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [active])

  const jump = (id: string) => {
    const el = document.getElementById(sectionDomId(id))
    if (!el) return
    // Optimistically mark active so the chip lights up before the scroll settles.
    setActive(id)
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <nav className="m-secnav" aria-label="Sections" ref={stripRef}>
      {MOBILE_SECTIONS.map((s) => {
        const isActive = s.id === active
        return (
          <button
            key={s.id}
            type="button"
            className="m-secnav-chip"
            aria-current={isActive ? 'true' : undefined}
            ref={(el) => {
              chipRefs.current[s.id] = el
            }}
            onClick={() => jump(s.id)}
          >
            {s.label}
          </button>
        )
      })}
    </nav>
  )
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
