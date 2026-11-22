import { useId, useState } from 'react'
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
          onClose={() => setAnchor(null)}
          title={info.title}
          bodyHtml={info.body}
          link={info.link}
          linkText={info.linkText}
          bodyId={bodyId}
        />
      )}
    </span>
  )
}
