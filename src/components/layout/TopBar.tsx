import { useTranslation } from 'react-i18next'
import { RealToggle } from '../inputs/RealToggle'
import { LanguageSwitch } from './LanguageSwitch'
import { ThemeSwitch } from './ThemeSwitch'
import { BrandMark } from './BrandMark'
import { CountrySelect } from './CountrySelect'
import { ResetControl } from './ResetControl'
import { useAppStore } from '../../store/useAppStore'

const TABS = ['dashboard', 'inputs', 'visuals', 'assumptions', 'faq'] as const

export function TopBar() {
  const { t } = useTranslation()
  const activeTab = useAppStore((s) => s.activeTab)
  const setActiveTab = useAppStore((s) => s.setActiveTab)

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="brand">
          <div className="brand-mark" aria-hidden>
            <BrandMark />
          </div>
          <div>
            <p className="brand-title">{t('app.title')}</p>
          </div>
        </div>
        <div className="topbar-actions">
          <CountrySelect />
          <LanguageSwitch />
          <ThemeSwitch />
          <RealToggle />
          <ResetControl buttonClassName="btn ghost" />
        </div>
      </div>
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
