import { RealToggle } from '../inputs/RealToggle'
import { BrandMark } from '../layout/BrandMark'
import { useTranslation } from 'react-i18next'

export function MobileAppBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation()

  return (
    <header className="m-appbar">
      <div className="m-appbar-inner">
        <div className="m-brand">
          <div className="m-brand-mark" aria-hidden>
            <BrandMark />
          </div>
          {/* The full name on two lines; the country moved next to the hero figure. */}
          <div className="m-brand-title">{t('app.title')}</div>
        </div>
        <div className="m-appbar-actions">
          <RealToggle compact />
          <button
            type="button"
            className="m-menu-btn"
            onClick={onOpenMenu}
            aria-label={t('mobile.openMenu')}
          >
            ⋯
          </button>
        </div>
      </div>
    </header>
  )
}
