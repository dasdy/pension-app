import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RealToggle } from '../inputs/RealToggle'
import { LanguageSwitch } from './LanguageSwitch'
import { ThemeSwitch } from './ThemeSwitch'
import { ConfirmDialog } from '../ConfirmDialog'
import { COUNTRIES } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'
import { countryName } from '../../i18n/countryText'

const TABS = ['dashboard', 'inputs', 'visuals', 'assumptions', 'faq'] as const

export function TopBar() {
  const { t } = useTranslation()
  const activeTab = useAppStore((s) => s.activeTab)
  const setActiveTab = useAppStore((s) => s.setActiveTab)
  const reset = useAppStore((s) => s.reset)
  const countryId = useAppStore((s) => s.countryId)
  const setCountry = useAppStore((s) => s.setCountry)
  const [confirmReset, setConfirmReset] = useState(false)

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="brand">
          <div className="brand-mark" aria-hidden>
            💰
          </div>
          <div>
            <p className="brand-title">{t('app.title')}</p>
          </div>
        </div>
        <div className="topbar-actions">
          <label className="country-picker" aria-label={t('country.label')}>
            <select value={countryId} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag ? `${c.flag} ` : ''}
                  {countryName(t, c)}
                </option>
              ))}
            </select>
          </label>
          <LanguageSwitch />
          <ThemeSwitch />
          <RealToggle />
          <button type="button" className="btn ghost" onClick={() => setConfirmReset(true)}>
            {t('reset.button')}
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmReset}
        destructive
        title={t('reset.title')}
        message={t('reset.message')}
        confirmLabel={t('reset.button')}
        onConfirm={() => {
          reset()
          setConfirmReset(false)
        }}
        onCancel={() => setConfirmReset(false)}
      />
      <nav className="tab-bar" aria-label={t('nav.mainViews')}>
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab ${activeTab === tab ? 'active' : ''}`}
            aria-current={activeTab === tab ? 'page' : undefined}
            onClick={() => setActiveTab(tab)}
          >
            {t(`tabs.${tab}`)}
          </button>
        ))}
      </nav>
    </header>
  )
}
