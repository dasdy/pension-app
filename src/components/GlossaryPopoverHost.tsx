import { useEffect, useId } from 'react'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../i18n/msg'
import { msg } from '../lib/msg'
import { GLOSSARY, type GlossaryTerm } from '../lib/glossary'
import { useGlossaryOpen } from '../hooks/useGlossaryOpen'
import { Popover } from './Popover'

/**
 * Singleton controller for glossary-term popovers. Mounted once in `App`.
 *
 * Glossary terms render as `<button class="glossary-link" data-glossary-term>`
 * — emitted both from JSX (`<GlossaryLink>`) and from glossary-HTML strings
 * (`{{gl:term}}` placeholders expanded by `<GlossaryHtml>`/popover bodies, injected
 * via `dangerouslySetInnerHTML`). Label and definition come from the `glossary`
 * catalog of the current language; a catalog `href` overrides the default link. Since
 * those buttons carry no React handlers, clicks are caught here by one
 * capture-phase document listener.
 */
export function GlossaryPopoverHost() {
  const { t, i18n } = useTranslation('glossary')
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
  const { term } = active
  const label = t(`${term}.label`)
  // A translated catalog may point at a localized article (e.g. uk Wikipedia).
  const hrefKey = `glossary:${term}.href`
  const link = i18n.exists(hrefKey) ? tMsg(t, msg(hrefKey)) : GLOSSARY[term].href
  return (
    <Popover
      className="glossary-pop"
      anchor={active.anchor}
      title={label}
      link={link}
      ariaLabel={label}
      bodyId={bodyId}
      modal
    >
      {t(`${term}.title`)}
    </Popover>
  )
}
