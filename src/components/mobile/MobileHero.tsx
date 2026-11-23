import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../../lib/countries/types'
import type { PickedSummary } from '../../lib/types'
import { fmt } from '../../lib/format'
import { TweenNumber } from '../TweenNumber'
import { getCountry } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'
import { countryName } from '../../i18n/countryText'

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
  const country = getCountry(useAppStore((s) => s.countryId))
  return (
    <section className="m-hero" aria-label={t('dashboard:mobile.hero.label')}>
      <div className="m-hero-label">{t('dashboard:mobile.hero.label')}</div>
      <div className="m-hero-total">
        <TweenNumber value={picked.total} format={(n) => fmt.money(n, currency)} />
      </div>
      <div className="m-hero-sub">
        {realMode
          ? t('dashboard:mobile.hero.subReal', { symbol })
          : t('dashboard:mobile.hero.subNominal', { symbol })}
        {' · '}
        <span className="m-hero-country">
          {country.flag ? `${country.flag} ` : ''}
          {countryName(t, country)}
        </span>
      </div>
      <div className="m-hero-chips">
        <div className="m-hero-chip">
          <div className="v">
            <TweenNumber value={picked.afterTax} format={(n) => fmt.moneyShort(n, currency)} />
          </div>
          <div className="l">{t('dashboard:mobile.hero.fromInvestments')}</div>
        </div>
        <div className="m-hero-chip">
          <div className="v">
            <TweenNumber value={picked.state} format={(n) => fmt.moneyShort(n, currency)} />
          </div>
          <div className="l">{t('dashboard:mobile.hero.fromState')}</div>
        </div>
        <div className="m-hero-chip">
          <div className="v">
            <TweenNumber value={picked.portfolio} format={(n) => fmt.moneyShort(n, currency)} />
          </div>
          <div className="l">{t('dashboard:mobile.hero.portfolio')}</div>
        </div>
      </div>
    </section>
  )
}
