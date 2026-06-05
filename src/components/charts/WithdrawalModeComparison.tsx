import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, WithdrawalMode } from '../../lib/types'
import { compareWithdrawalModes } from '../../lib/withdrawalModeCompare'

export function WithdrawalModeComparison({ appState }: { appState: AppState }) {
  const currency = getCountry(appState.countryId).currency
  const real = appState.realMode
  const rows = compareWithdrawalModes(appState)

  // The fixed-rate row uses the user's own withdrawal rate, so label it with that rate.
  const ratePct = Math.round(appState.withdrawalRate * 1000) / 10
  const labelFor = (mode: WithdrawalMode) =>
    mode === 'amortized' ? 'Amortized' : `Fixed ${ratePct}%`

  return (
    <table className="snapshot-table">
      <caption className="sr-only">Withdrawal sizing comparison: amortized vs fixed-rate</caption>
      <thead>
        <tr>
          <th scope="col">Sizing</th>
          <th scope="col" style={{ textAlign: 'right' }}>
            After-tax / mo
          </th>
          <th scope="col" style={{ textAlign: 'right' }}>
            Lifetime tax
          </th>
          <th scope="col" style={{ textAlign: 'right' }}>
            Depletes at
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
                  {labelFor(r.mode)}
                  {isActive ? ' · active' : ''}
                </span>
              </td>
              <td className="num num-col">{fmt.moneyShort(afterTax, currency)}</td>
              <td className="num num-col">{fmt.moneyShort(tax, currency)}</td>
              <td className="num num-col">
                {r.depletionAge === null ? `lasts to ${appState.lifeExp}` : `age ${r.depletionAge}`}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
