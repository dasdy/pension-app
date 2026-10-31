import { getCountry } from '../../../lib/countries'
import { INFO } from '../../../lib/info'
import type { WithdrawalMode, WithdrawalStrategy } from '../../../lib/types'
import { WITHDRAWAL_MODE_LABELS, WITHDRAWAL_STRATEGY_LABELS } from '../../../lib/withdrawalStrategy'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../../store/useAppStore'
import { InfoBtn } from '../InfoBtn'
import { InputSection, type InputsLayout } from '../InputSection'
import { InputRow, PctInput } from '../NumInput'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../../i18n/msg'

export function AssumptionsSection({ layout }: { layout: InputsLayout }) {
  const { t } = useTranslation()
  const state = useAppStore(useShallow((s) => ({ ...selectCountrySlice(s), setField: s.setField })))
  const country = getCountry(state.countryId)

  return (
    <InputSection
      layout={layout}
      title="5. Assumptions"
      subtitle="inflation, return during retirement"
      defaultOpen={layout === 'grid'}
    >
      <fieldset>
        <legend className="sr-only">5. Assumptions</legend>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 12,
            fontSize: 12,
            color: 'var(--muted)',
          }}
        >
          <span>What varies vs fixed in projections?</span>
          <InfoBtn info={INFO.simulations} />
        </div>
        <InputRow label="Inflation" info={<InfoBtn info={INFO.inflation} />}>
          <PctInput value01={state.inflation} onChange={(v) => state.setField('inflation', v)} />
        </InputRow>
        <InputRow
          label={
            country.inflationVolatility
              ? `Model inflation volatility (AR(1)) — σ ${(country.inflationVolatility.sigma * 100).toFixed(1)}%, ρ ${country.inflationVolatility.persistence.toFixed(2)}`
              : 'Model inflation volatility (AR(1))'
          }
          info={<InfoBtn info={INFO.modelInflationVolatility} />}
        >
          <input
            type="checkbox"
            checked={state.modelInflationVolatility}
            onChange={(e) => state.setField('modelInflationVolatility', e.target.checked)}
          />
        </InputRow>
        <InputRow label="Return during retirement" info={<InfoBtn info={INFO.retirementReturn} />}>
          <PctInput
            value01={state.retirementReturn}
            onChange={(v) => state.setField('retirementReturn', v)}
          />
        </InputRow>
        <div className="in-row">
          <span>
            Withdrawal sizing
            <InfoBtn info={INFO.withdrawalMode} />
          </span>
          <div
            className="withdrawal-strategy-mode"
            role="radiogroup"
            aria-label="Withdrawal sizing"
          >
            {(Object.keys(WITHDRAWAL_MODE_LABELS) as WithdrawalMode[]).map((key) => (
              <label key={key} className="withdrawal-strategy-mode-opt">
                <input
                  type="radio"
                  name="withdrawal-mode"
                  checked={state.withdrawalMode === key}
                  onChange={() => state.setField('withdrawalMode', key)}
                />
                <span>{tMsg(t, WITHDRAWAL_MODE_LABELS[key])}</span>
              </label>
            ))}
          </div>
          {state.withdrawalMode === 'fixedRate' && (
            <InputRow label="Withdrawal rate">
              <PctInput
                value01={state.withdrawalRate}
                onChange={(v) => state.setField('withdrawalRate', v)}
              />
            </InputRow>
          )}
          <div className="in-hint">
            {state.withdrawalMode === 'fixedRate'
              ? 'Draw this % of the pot in year one, then hold that amount constant in real terms. Too high depletes early; the Monte Carlo card shows the highest rate that survived 90% of simulated paths.'
              : 'The draw is solved so the deterministic projection spends the pot down to zero exactly at your life-expectancy age. Actual returns vary, so the Monte Carlo paths can run out earlier or leave a balance.'}
          </div>
        </div>
        <div className="in-row">
          <span>
            Withdrawal sequencing
            <InfoBtn info={INFO.withdrawalStrategy} />
          </span>
          <div
            className="withdrawal-strategy-mode"
            role="radiogroup"
            aria-label="Withdrawal sequencing"
          >
            {(Object.keys(WITHDRAWAL_STRATEGY_LABELS) as WithdrawalStrategy[]).map((key) => (
              <label key={key} className="withdrawal-strategy-mode-opt">
                <input
                  type="radio"
                  name="withdrawal-strategy"
                  checked={state.withdrawalStrategy === key}
                  onChange={() => state.setField('withdrawalStrategy', key)}
                />
                <span>{tMsg(t, WITHDRAWAL_STRATEGY_LABELS[key])}</span>
              </label>
            ))}
          </div>
          <div className="in-hint">
            Taxable-first usually minimises lifetime tax; lowest-tax-first is counter-intuitive.
          </div>
        </div>
      </fieldset>
    </InputSection>
  )
}
