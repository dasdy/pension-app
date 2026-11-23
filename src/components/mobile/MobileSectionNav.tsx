import { useEffect, useRef, useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { useScrollEdges } from '../../hooks/useScrollEdges'
import { MOBILE_SECTIONS, sectionDomId, type MobileSectionId } from './mobileSections'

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
  const { t } = useTranslation()
  const [active, setActive] = useState<MobileSectionId>(MOBILE_SECTIONS[0])
  const stripRef = useRef<HTMLDivElement>(null)
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  useScrollEdges(stripRef)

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
      let current: MobileSectionId = MOBILE_SECTIONS[0]
      for (const id of MOBILE_SECTIONS) {
        const el = document.getElementById(sectionDomId(id))
        if (!el) continue
        if (el.getBoundingClientRect().top <= line) current = id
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

  const jump = (id: MobileSectionId) => {
    const el = document.getElementById(sectionDomId(id))
    if (!el) return
    // Optimistically mark active so the chip lights up before the scroll settles.
    setActive(id)
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <nav className="m-secnav scroll-fade" aria-label={t('mobile.sections.nav')} ref={stripRef}>
      {MOBILE_SECTIONS.map((id) => {
        const isActive = id === active
        return (
          <button
            key={id}
            type="button"
            className="m-secnav-chip"
            aria-current={isActive ? 'true' : undefined}
            ref={(el) => {
              chipRefs.current[id] = el
            }}
            onClick={() => jump(id)}
          >
            {t(`mobile.sections.${id}.label`)}
          </button>
        )
      })}
    </nav>
  )
}

import { prefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
