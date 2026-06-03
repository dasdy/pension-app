import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { compareWithdrawalStrategies } from '../../lib/strategyCompare'
import type { AppState, WithdrawalStrategy } from '../../lib/types'

const LABELS: Record<WithdrawalStrategy, string> = {
  proRata: 'Pro-rata',
  taxableFirst: 'Taxable first',
  taxEfficient: 'Lowest-tax first',
}

export function StrategyComparison({ appState }: { appState: AppState }) {
  const currency = getCountry(appState.countryId).currency
  const real = appState.realMode
  const rows = compareWithdrawalStrategies(appState)

  return (
    <table className="snapshot-table">
      <caption className="sr-only">Withdrawal strategy comparison</caption>
      <thead>
        <tr>
          <th scope="col">Strategy</th>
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
          const isActive = r.strategy === appState.withdrawalStrategy
          const afterTax = real ? r.afterTaxReal : r.afterTaxNom
          const tax = real ? r.lifetimeWithdrawalTaxReal : r.lifetimeWithdrawalTaxNom
          return (
            <tr key={r.strategy}>
              <td>
                <span className={`pill ${isActive ? 'pill-info' : 'pill-good'}`}>
                  {LABELS[r.strategy]}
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
