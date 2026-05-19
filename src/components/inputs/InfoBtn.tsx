import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { InfoContent } from '../../lib/info'

interface InfoBtnProps {
  info: InfoContent
}

export function InfoBtn({ info }: InfoBtnProps) {
  const [open, setOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 0, arrowLeft: 12 })

  const position = useCallback(() => {
    const btn = btnRef.current
    const pop = popRef.current
    if (!btn || !pop) return
    const r = btn.getBoundingClientRect()
    const popW = 280
    const popH = pop.offsetHeight || 120
    const pad = 10
    const vw = window.innerWidth
    const vh = window.innerHeight
    let left = r.left - 8
    if (left + popW > vw - pad) left = vw - popW - pad
    if (left < pad) left = pad
    let top = r.bottom + 8
    if (top + popH > vh - pad && r.top - 8 - popH >= pad) top = r.top - 8 - popH
    const btnCenter = r.left + r.width / 2
    let arrowLeft = btnCenter - left - 4
    arrowLeft = Math.max(10, Math.min(popW - 18, arrowLeft))
    setPos({ top, left, arrowLeft })
  }, [])

  useEffect(() => {
    if (!open) return
    position()
    const close = () => setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('click', close)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('click', close)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open, position])

  const popover =
    open &&
    createPortal(
      <div
        ref={popRef}
        className="info-pop"
        style={{
          top: pos.top,
          left: pos.left,
          display: 'block',
          ['--arrow-left' as string]: `${pos.arrowLeft}px`,
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={info.title}
      >
        <div className="info-pop-title">{info.title}</div>
        <div className="info-pop-body" dangerouslySetInnerHTML={{ __html: info.body }} />
        {info.link && (
          <a className="info-pop-link" href={info.link} target="_blank" rel="noopener noreferrer">
            {info.linkText ?? 'Learn more'} ↗
          </a>
        )}
      </div>,
      document.body,
    )

  return (
    <span className="info-wrap">
      <button
        ref={btnRef}
        type="button"
        className={`info-btn ${open ? 'active' : ''}`}
        aria-label={`More info: ${info.title}`}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen((o) => !o)
          requestAnimationFrame(position)
        }}
      >
        i
      </button>
      {popover}
    </span>
  )
}
