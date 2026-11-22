import { useTranslation } from 'react-i18next'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { requiredMonthlyContribution } from '../../lib/goalSeek'
import { ageConflict } from '../../lib/ageBounds'
import { tMsg } from '../../i18n/msg'
import { INFO } from '../../lib/info'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../store/useAppStore'
import { GlossaryHtml } from '../GlossaryHtml'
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
  const { t } = useTranslation(['common', 'dashboard'])
  const state = useAppStore(useShallow((s) => ({ ...selectCountrySlice(s), setField: s.setField })))
  const currency = getCountry(state.countryId).currency

  const override = state.goalSeekTargetOverride
  const defaultTarget = Math.round(calc.spendTargetMonthly(state))
  const target = override ?? defaultTarget

  // Contradictory ages have no meaningful answer; never show "reachable" for them.
  const conflict = ageConflict(state)
  const result =
    !conflict && target > 0
      ? requiredMonthlyContribution({ ...state, realMode: true }, target)
      : null
  const currentContrib = calc.totalMonthlyContrib(state)
  const gap = result ? Math.max(0, result.totalMonthly - currentContrib) : 0

  return (
    <section className="card card-pad-lg goalseek-card">
      <header style={{ marginBottom: 14 }}>
        <h2 className="kpi-label" style={{ margin: 0 }}>
          {t('dashboard:goalSeek.title')}
          <InfoBtn info={INFO.goalSeek} />
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted)', margin: '4px 0 0' }}>
          {t('dashboard:goalSeek.subtitle')}
        </p>
      </header>

      <div className="goalseek-target-row">
        <label className="goalseek-target-label" htmlFor="goalseek-target">
          {t('dashboard:goalSeek.targetLabel')}
          <span className="goalseek-target-unit">
            {t('dashboard:goalSeek.targetUnit', { symbol: currency.symbol })}
          </span>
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
            title={t('dashboard:goalSeek.resetTitle')}
          >
            {t('dashboard:goalSeek.reset')}
          </button>
        )}
      </div>

      {conflict ? (
        <p className="plan-conflict" role="alert">
          {tMsg(t, conflict)}
        </p>
      ) : !result ? (
        <p className="goalseek-hint">{t('dashboard:goalSeek.needInputs')}</p>
      ) : result.reachable ? (
        <div className="goalseek-result">
          <div className="kpi-label" style={{ margin: 0 }}>
            {t('dashboard:goalSeek.required')}
          </div>
          <div className="kpi-value num">
            {fmt.money(result.totalMonthly, currency)}
            <span className="kpi-value-unit">{t('units.perMonth')}</span>
            <span className="goalseek-ok"> {t('dashboard:goalSeek.reachable')}</span>
          </div>
          <div className="kpi-sub num">
            {gap > 0 ? (
              <GlossaryHtml
                html={t('dashboard:goalSeek.gapHtml', {
                  current: fmt.money(currentContrib, currency),
                  gap: fmt.money(gap, currency),
                })}
              />
            ) : (
              t('dashboard:goalSeek.onTrack', { current: fmt.money(currentContrib, currency) })
            )}
          </div>
        </div>
      ) : (
        <div className="goalseek-result">
          <div className="goalseek-unreachable">
            <GlossaryHtml
              html={t('dashboard:goalSeek.unreachableHtml', {
                amount: fmt.money(result.totalMonthly, currency),
              })}
            />
          </div>
        </div>
      )}
    </section>
  )
}
