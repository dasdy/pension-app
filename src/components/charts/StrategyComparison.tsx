import { useTranslation } from 'react-i18next'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { compareWithdrawalStrategies } from '../../lib/strategyCompare'
import type { AppState } from '../../lib/types'

export function StrategyComparison({ appState }: { appState: AppState }) {
  const { t } = useTranslation(['common', 'charts'])
  const currency = getCountry(appState.countryId).currency
  const real = appState.realMode
  const rows = compareWithdrawalStrategies(appState)

  return (
    <table className="snapshot-table">
      <caption className="sr-only">{t('charts:strategyCompare.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('charts:strategyCompare.column')}</th>
          <th scope="col" style={{ textAlign: 'right' }}>
            {t('charts:compareTable.afterTax')}
          </th>
          <th scope="col" style={{ textAlign: 'right' }}>
            {t('charts:compareTable.lifetimeTax')}
          </th>
          <th scope="col" style={{ textAlign: 'right' }}>
            {t('charts:compareTable.depletesAt')}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const isActive = r.strategy === appState.withdrawalStrategy
          const afterTax = real ? r.afterTaxReal : r.afterTaxNom
          const tax = real ? r.lifetimeWithdrawalTaxReal : r.lifetimeWithdrawalTaxNom
          const label = t(`charts:strategyCompare.${r.strategy}`)
          return (
            <tr key={r.strategy}>
              <td>
                <span className={`pill ${isActive ? 'pill-info' : 'pill-good'}`}>
                  {isActive ? t('charts:compareTable.active', { label }) : label}
                </span>
              </td>
              <td className="num num-col">{fmt.moneyShort(afterTax, currency)}</td>
              <td className="num num-col">{fmt.moneyShort(tax, currency)}</td>
              <td className="num num-col">
                {r.depletionAge === null
                  ? t('charts:compareTable.lastsTo', { age: appState.lifeExp })
                  : t('charts:compareTable.depletesAge', { age: r.depletionAge })}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
