import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useInfoContent } from '../../hooks/useInfoContent'
import type { InfoRef } from '../../lib/info'
import { Popover } from '../Popover'

interface InfoBtnProps {
  info: InfoRef
}

export function InfoBtn({ info: infoRef }: InfoBtnProps) {
  const { t } = useTranslation()
  const info = useInfoContent(infoRef)
  const bodyId = useId()
  // The open state *is* the anchor element
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const open = anchor !== null

  useEffect(() => {
    if (!open) return
    const close = () => setAnchor(null)
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Element | null
      if (target?.closest('.info-pop')) return
      close()
    }
    document.addEventListener('click', onDocClick)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('click', onDocClick)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  return (
    <span className="info-wrap">
      <button
        type="button"
        className={`info-btn ${open ? 'active' : ''}`}
        aria-label={t('info.moreInfo', { title: info.title })}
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
          bodyId={bodyId}
          modal
        />
      )}
    </span>
  )
}
