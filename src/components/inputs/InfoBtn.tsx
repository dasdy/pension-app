import { useEffect, useState } from 'react'
import type { InfoContent } from '../../lib/info'
import { Popover } from '../Popover'

interface InfoBtnProps {
  info: InfoContent
}

export function InfoBtn({ info }: InfoBtnProps) {
  // The open state *is* the anchor element (captured in the click handler, so
  // we never read a ref during render); null means closed.
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const open = anchor !== null

  useEffect(() => {
    if (!open) return
    const close = () => setAnchor(null)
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
  }, [open])

  return (
    <span className="info-wrap">
      <button
        type="button"
        className={`info-btn ${open ? 'active' : ''}`}
        aria-label={`More info: ${info.title}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          const btn = e.currentTarget
          setAnchor((cur) => (cur ? null : btn))
        }}
      >
        i
      </button>
      {anchor && (
        <Popover
          anchor={anchor}
          title={info.title}
          bodyHtml={info.body}
          link={info.link}
          linkText={info.linkText}
          ariaLabel={info.title}
        />
      )}
    </span>
  )
}
