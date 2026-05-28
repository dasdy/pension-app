import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const POP_W = 280

interface PopoverProps {
  /** Element to anchor against (positioned just below it, flipped above if needed). */
  anchor: HTMLElement | null
  /** Bold heading line. */
  title?: string | undefined
  /** Trusted HTML body (author-controlled). Mutually exclusive with `children`. */
  bodyHtml?: string | undefined
  /** Plain-React body. Used when the text is not an HTML string. */
  children?: ReactNode
  /** Optional external "Learn more ↗" link. */
  link?: string | undefined
  linkText?: string | undefined
  /** Extra class on the `.info-pop` root (e.g. `glossary-pop` for the singleton glossary popover). */
  className?: string | undefined
  ariaLabel?: string | undefined
}

/**
 * Presentational popover shell shared by `InfoBtn` and `GlossaryPopoverHost`:
 * a portaled `.info-pop` card positioned against an anchor element, with a
 * title, body, and optional external link. It owns layout only — open/close
 * policy (outside-click, Esc, scroll) lives with each caller, which simply
 * mounts/unmounts this component.
 */
export function Popover({
  anchor,
  title,
  bodyHtml,
  children,
  link,
  linkText,
  className,
  ariaLabel,
}: PopoverProps) {
  const popRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useLayoutEffect(() => {
    const pop = popRef.current
    if (!anchor || !pop) return
    // Inline terms can wrap across lines; anchor to the first line box.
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

  return createPortal(
    <div
      ref={popRef}
      className={`info-pop${className ? ` ${className}` : ''}`}
      style={{ top: pos.top, left: pos.left, display: 'block' }}
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-label={ariaLabel ?? title}
    >
      {title && <div className="info-pop-title">{title}</div>}
      {bodyHtml != null ? (
        <div className="info-pop-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
      ) : (
        <div className="info-pop-body">{children}</div>
      )}
      {link && (
        <a className="info-pop-link" href={link} target="_blank" rel="noopener noreferrer">
          {linkText ?? 'Learn more'} ↗
        </a>
      )}
    </div>,
    document.body,
  )
}
