import { useTranslation } from 'react-i18next'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, WithdrawalMode } from '../../lib/types'
import { compareWithdrawalModes } from '../../lib/withdrawalModeCompare'

export function WithdrawalModeComparison({ appState }: { appState: AppState }) {
  const { t } = useTranslation(['common', 'charts'])
  const currency = getCountry(appState.countryId).currency
  const real = appState.realMode
  const rows = compareWithdrawalModes(appState)

  // The fixed-rate row uses the user's own withdrawal rate, so label it with that rate.
  const ratePct = Math.round(appState.withdrawalRate * 1000) / 10
  const labelFor = (mode: WithdrawalMode) =>
    mode === 'amortized'
      ? t('charts:modeCompare.amortized')
      : t('charts:modeCompare.fixed', { rate: ratePct })

  return (
    <table className="snapshot-table">
      <caption className="sr-only">{t('charts:modeCompare.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('charts:modeCompare.column')}</th>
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
          const isActive = r.mode === appState.withdrawalMode
          const afterTax = real ? r.afterTaxReal : r.afterTaxNom
          const tax = real ? r.lifetimeWithdrawalTaxReal : r.lifetimeWithdrawalTaxNom
          return (
            <tr key={r.mode}>
              <td>
                <span className={`pill ${isActive ? 'pill-info' : 'pill-good'}`}>
                  {isActive
                    ? t('charts:compareTable.active', { label: labelFor(r.mode) })
                    : labelFor(r.mode)}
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
