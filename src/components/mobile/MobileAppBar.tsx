import { RealToggle } from '../inputs/RealToggle'
import { getCountry } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'

export function MobileAppBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation()
  const countryId = useAppStore((s) => s.countryId)
  const country = getCountry(countryId)
  const flag = country.flag ? `${country.flag} ` : ''

  return (
    <header className="m-appbar">
      <div className="m-appbar-inner">
        <div className="m-brand">
          <div className="m-brand-mark" aria-hidden>
            💰
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="m-brand-title">Pension</div>
            <div className="m-brand-sub">
              {flag}
              {tMsg(t, country.nameKey)}
            </div>
          </div>
        </div>
        <div className="m-appbar-actions">
          <RealToggle />
          <button type="button" className="m-menu-btn" onClick={onOpenMenu} aria-label="Open menu">
            ⋯
          </button>
        </div>
      </div>
    </header>
  )
}
