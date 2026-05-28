import { useEffect, useState } from 'react'
import { GLOSSARY, type GlossaryTerm } from '../lib/glossary'
import { Popover } from './Popover'

interface Active {
  term: GlossaryTerm
  anchor: HTMLElement
}

/**
 * Singleton controller for glossary-term popovers. Mounted once in `App`.
 *
 * Glossary terms render as `<button class="glossary-link" data-glossary-term>`
 * — emitted both from JSX (`<GlossaryLink>`) and from React-free HTML strings
 * (`gl()` in `lib/glossary.ts`, injected via `dangerouslySetInnerHTML`). Since
 * those buttons carry no React handlers, clicks are caught here by one
 * capture-phase document listener.
 *
 * Capture phase is required: `InfoBtn`'s popover `stopPropagation`s its own
 * clicks in the bubble phase, so a delegated bubble listener would never see a
 * glossary term clicked inside an open info popover. Catching in capture also
 * lets us `stopPropagation()` the term click, which (a) keeps a parent info
 * popover open so the two layers stack, and (b) stops the click reaching any
 * underlying interactive parent.
 */
export function GlossaryPopoverHost() {
  const [active, setActive] = useState<Active | null>(null)

  useEffect(() => {
    const onClickCapture = (e: MouseEvent) => {
      const target = e.target as Element | null
      if (!target) return

      const termEl = target.closest<HTMLElement>('[data-glossary-term]')
      if (termEl) {
        // Consume the click so it neither closes a parent popover nor triggers
        // an underlying interactive parent.
        e.stopPropagation()
        const term = termEl.dataset['glossaryTerm']
        if (term && term in GLOSSARY) {
          setActive((cur) =>
            cur?.anchor === termEl ? null : { term: term as GlossaryTerm, anchor: termEl },
          )
        }
        return
      }

      // Clicks inside the glossary popover itself (e.g. the "Learn more" link)
      // must not dismiss it; anything else does.
      if (target.closest('.glossary-pop')) return
      setActive(null)
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    const close = () => setActive(null)

    document.addEventListener('click', onClickCapture, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('click', onClickCapture, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [])

  if (!active) return null
  const entry = GLOSSARY[active.term]
  return (
    <Popover
      className="glossary-pop"
      anchor={active.anchor}
      title={entry.label}
      link={entry.href}
      linkText="Learn more"
      ariaLabel={entry.label}
    >
      {entry.title}
    </Popover>
  )
}
