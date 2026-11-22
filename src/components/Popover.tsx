import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { expandGlossary } from '../i18n/glossaryHtml'
import { Overlay } from './overlay/Overlay'

const POP_W = 280

interface PopoverProps {
  anchor: HTMLElement | null
  onClose: () => void
  title?: string | undefined
  bodyHtml?: string | undefined
  children?: ReactNode
  link?: string | undefined
  linkText?: string | undefined
  className?: string | undefined
  bodyId?: string | undefined
}

/**
 * Non-modal info popover anchored under (or above) `anchor`. Behaviour (Esc, outside click,
 * Tab-out, focus return, stacking) comes from `Overlay`; this component positions it and
 * lays out the title, body and "Learn more" link.
 */
export function Popover({
  anchor,
  onClose,
  title,
  bodyHtml,
  children,
  link,
  linkText,
  className,
  bodyId,
}: PopoverProps) {
  const { t } = useTranslation()
  const panelRef = useRef<HTMLElement | null>(null)
  const titleId = bodyId ? `${bodyId}-title` : undefined
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useLayoutEffect(() => {
    const pop = panelRef.current
    if (!anchor || !pop) return
    const rects = anchor.getClientRects()
    const r = rects.length > 0 ? rects[0] : anchor.getBoundingClientRect()
    const popH = pop.offsetHeight || 120
    const pad = 10
    const vw = window.innerWidth
    const vh = window.innerHeight
    let left = r.left - 8
    if (left + POP_W > vw - pad) left = vw - POP_W - pad
    if (left < pad) left = pad
    let top = r.bottom + 8
    if (top + popH > vh - pad && r.top - 8 - popH >= pad) top = r.top - 8 - popH
    setPos({ top, left })
  }, [anchor])

  return (
    <Overlay
      modal={false}
      onClose={onClose}
      panelRef={panelRef}
      className={`info-pop${className ? ` ${className}` : ''}`}
      style={{ top: pos.top, left: pos.left }}
      ariaLabel={title}
      ariaLabelledBy={title && titleId ? titleId : undefined}
      ariaDescribedBy={bodyId}
    >
      {title && (
        <div id={titleId} className="info-pop-title">
          {title}
        </div>
      )}
      {bodyHtml != null ? (
        <div
          id={bodyId}
          className="info-pop-body"
          dangerouslySetInnerHTML={{ __html: expandGlossary(bodyHtml) }}
        />
      ) : (
        <div id={bodyId} className="info-pop-body">
          {children}
        </div>
      )}
      {link && (
        <a className="info-pop-link" href={link} target="_blank" rel="noopener noreferrer">
          {linkText ?? t('popover.learnMore')} ↗
        </a>
      )}
    </Overlay>
  )
}
