import { useEffect, useId } from 'react'
import { GLOSSARY, type GlossaryTerm } from '../lib/glossary'
import { useGlossaryOpen } from '../hooks/useGlossaryOpen'
import { Popover } from './Popover'

/**
 * Singleton controller for glossary-term popovers. Mounted once in `App`.
 *
 * Glossary terms render as `<button class="glossary-link" data-glossary-term>`
 * — emitted both from JSX (`<GlossaryLink>`) and from React-free HTML strings
 * (`gl()` in `lib/glossary.ts`, injected via `dangerouslySetInnerHTML`). Since
 * those buttons carry no React handlers, clicks are caught here by one
 * capture-phase document listener.
 */
export function GlossaryPopoverHost() {
  const { active, toggle, close } = useGlossaryOpen()
  const bodyId = useId()

  useEffect(() => {
    document.querySelectorAll<HTMLElement>('[data-glossary-term]').forEach((el) => {
      el.setAttribute('aria-expanded', active?.anchor === el ? 'true' : 'false')
    })
  }, [active])

  useEffect(() => {
    const onClickCapture = (e: MouseEvent) => {
      const target = e.target as Element | null
      if (!target) return

      const termEl = target.closest<HTMLElement>('[data-glossary-term]')
      if (termEl) {
        e.stopPropagation()
        const term = termEl.dataset['glossaryTerm']
        if (term && term in GLOSSARY) {
          toggle(term as GlossaryTerm, termEl)
        }
        return
      }

      if (target.closest('.glossary-pop')) return
      close()
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }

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
  }, [toggle, close])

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
      bodyId={bodyId}
      modal
    >
      {entry.title}
    </Popover>
  )
}
