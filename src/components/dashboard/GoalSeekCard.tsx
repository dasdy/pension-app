import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { requiredMonthlyContribution } from '../../lib/goalSeek'
import { INFO } from '../../lib/info'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../store/useAppStore'
import { InfoBtn } from '../inputs/InfoBtn'
import { NumInput } from '../inputs/NumInput'

/**
 * Dashboard "Reach your target" card. Reverse-solves the total monthly contribution
 * needed to fund a target retirement income. The target defaults to the user's current
 * lifestyle/lean spend (today's money, via `calc.spendTargetMonthly`) and can be overridden;
 * the override is persisted per-country in `state.goalSeekTargetOverride`.
 *
 * Always solved in real terms (`realMode: true`) because both the default and the override
 * are today's-money figures — this keeps the card stable under the global real/nominal toggle.
 */
export function GoalSeekCard() {
  const state = useAppStore(useShallow((s) => ({ ...selectCountrySlice(s), setField: s.setField })))
  const currency = getCountry(state.countryId).currency

  const override = state.goalSeekTargetOverride
  const defaultTarget = Math.round(calc.spendTargetMonthly(state))
  const target = override ?? defaultTarget

  const result =
    target > 0 ? requiredMonthlyContribution({ ...state, realMode: true }, target) : null
  const currentContrib = calc.totalMonthlyContrib(state)
  const gap = result ? Math.max(0, result.totalMonthly - currentContrib) : 0

  return (
    <section className="card card-pad-lg goalseek-card">
      <header style={{ marginBottom: 14 }}>
        <h2 className="kpi-label" style={{ margin: 0 }}>
          Reach your target
          <InfoBtn info={INFO.goalSeek} />
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted)', margin: '4px 0 0' }}>
          the total monthly contribution it would take to fund this income in retirement
        </p>
      </header>

      <div className="goalseek-target-row">
        <label className="goalseek-target-label" htmlFor="goalseek-target">
          Target monthly income
          <span className="goalseek-target-unit">today's {currency.symbol}</span>
        </label>
        <NumInput
          id="goalseek-target"
          value={target}
          onChange={(v) => state.setField('goalSeekTargetOverride', v)}
          step={100}
          min={0}
          suffix={currency.symbol}
        />
        {override !== null && (
          <button
            type="button"
            className="goalseek-reset"
            onClick={() => state.setField('goalSeekTargetOverride', null)}
            title="Reset to your current spending target"
          >
            ↺ reset
          </button>
        )}
      </div>

      {!result ? (
        <p className="goalseek-hint">Set your salary and expenses first to get a target.</p>
      ) : result.reachable ? (
        <div className="goalseek-result">
          <div className="kpi-label" style={{ margin: 0 }}>
            Required contribution
          </div>
          <div className="kpi-value num">
            {fmt.money(result.totalMonthly, currency)}
            <span className="kpi-value-unit">/mo</span>
            <span className="goalseek-ok"> ✓ reachable</span>
          </div>
          <div className="kpi-sub num">
            now {fmt.money(currentContrib, currency)}/mo ·{' '}
            {gap > 0 ? (
              <>
                gap <strong>{fmt.money(gap, currency)}/mo</strong>
              </>
            ) : (
              "you're already on track"
            )}
          </div>
        </div>
      ) : (
        <div className="goalseek-result">
          <div className="goalseek-unreachable">
            Out of reach on contributions alone — even{' '}
            <strong className="num">{fmt.money(result.totalMonthly, currency)}/mo</strong> falls
            short. Try a later retirement age or higher returns.
          </div>
        </div>
      )}
    </section>
  )
}
