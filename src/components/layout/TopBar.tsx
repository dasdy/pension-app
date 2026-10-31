import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RealToggle } from '../inputs/RealToggle'
import { LanguageSwitch } from './LanguageSwitch'
import { ConfirmDialog } from '../ConfirmDialog'
import { COUNTRIES } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'
import { tMsg } from '../../i18n/msg'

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
          <label className="country-picker" aria-label="Country">
            <select value={countryId} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag ? `${c.flag} ` : ''}
                  {tMsg(t, c.nameKey)}
                </option>
              ))}
            </select>
          </label>
          <LanguageSwitch />
          <RealToggle />
          <button type="button" className="btn ghost" onClick={() => setConfirmReset(true)}>
            Reset
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmReset}
        destructive
        title="Reset all inputs?"
        message="This clears your saved values for this country and can't be undone."
        confirmLabel="Reset"
        onConfirm={() => {
          reset()
          setConfirmReset(false)
        }}
        onCancel={() => setConfirmReset(false)}
      />
      <nav className="tab-bar" aria-label="Main views">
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
