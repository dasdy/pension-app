import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../../lib/countries/types'
import type { PickedSummary } from '../../lib/types'
import { fmt } from '../../lib/format'

export function MobileHero({
  picked,
  currency,
  realMode,
}: {
  picked: PickedSummary
  currency: CurrencyDef
  realMode: boolean
}) {
  const { t } = useTranslation(['common', 'dashboard'])
  const symbol = currency.symbol
  return (
    <section className="m-hero" aria-label={t('dashboard:mobile.hero.label')}>
      <div className="m-hero-label">{t('dashboard:mobile.hero.label')}</div>
      <div className="m-hero-total">{fmt.money(picked.total, currency)}</div>
      <div className="m-hero-sub">
        {realMode
          ? t('dashboard:mobile.hero.subReal', { symbol })
          : t('dashboard:mobile.hero.subNominal', { symbol })}
      </div>
      <div className="m-hero-chips">
        <div className="m-hero-chip">
          <div className="v">{fmt.moneyShort(picked.afterTax, currency)}</div>
          <div className="l">{t('dashboard:mobile.hero.fromInvestments')}</div>
        </div>
        <div className="m-hero-chip">
          <div className="v">{fmt.moneyShort(picked.state, currency)}</div>
          <div className="l">{t('dashboard:mobile.hero.fromState')}</div>
        </div>
        <div className="m-hero-chip">
          <div className="v">{fmt.moneyShort(picked.portfolio, currency)}</div>
          <div className="l">{t('dashboard:mobile.hero.portfolio')}</div>
        </div>
      </div>
    </section>
  )
}
