import { getCountry } from '../../../lib/countries'
import { fmt } from '../../../lib/format'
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
  const { t } = useTranslation(['common', 'inputs'])
  const state = useAppStore(useShallow((s) => ({ ...selectCountrySlice(s), setField: s.setField })))
  const country = getCountry(state.countryId)

  return (
    <InputSection
      layout={layout}
      title={t('inputs:assumptions.title')}
      subtitle={t('inputs:assumptions.subtitle')}
      defaultOpen={layout === 'grid'}
    >
      <fieldset>
        <legend className="sr-only">{t('inputs:assumptions.title')}</legend>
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
          <span>{t('inputs:assumptions.variesFixed')}</span>
          <InfoBtn info={INFO.simulations} />
        </div>
        <InputRow
          label={t('inputs:assumptions.inflation')}
          info={<InfoBtn info={INFO.inflation} />}
        >
          <PctInput value01={state.inflation} onChange={(v) => state.setField('inflation', v)} />
        </InputRow>
        <InputRow
          label={
            country.inflationVolatility
              ? t('inputs:assumptions.inflationVolatilityParams', {
                  sigma: fmt.decimal(
                    country.inflationVolatility.sigma * 100,
                    1,
                    country.currency.locale,
                  ),
                  rho: fmt.decimal(
                    country.inflationVolatility.persistence,
                    2,
                    country.currency.locale,
                  ),
                })
              : t('inputs:assumptions.inflationVolatility')
          }
          info={<InfoBtn info={INFO.modelInflationVolatility} />}
        >
          <input
            type="checkbox"
            checked={state.modelInflationVolatility}
            onChange={(e) => state.setField('modelInflationVolatility', e.target.checked)}
          />
        </InputRow>
        <InputRow
          label={t('inputs:assumptions.retirementReturn')}
          info={<InfoBtn info={INFO.retirementReturn} />}
        >
          <PctInput
            value01={state.retirementReturn}
            onChange={(v) => state.setField('retirementReturn', v)}
          />
        </InputRow>
        <div className="in-row">
          <span>
            {t('inputs:assumptions.sizing')}
            <InfoBtn info={INFO.withdrawalMode} />
          </span>
          <div
            className="withdrawal-strategy-mode"
            role="radiogroup"
            aria-label={t('inputs:assumptions.sizing')}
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
            <InputRow label={t('inputs:assumptions.withdrawalRate')}>
              <PctInput
                value01={state.withdrawalRate}
                onChange={(v) => state.setField('withdrawalRate', v)}
              />
            </InputRow>
          )}
          <div className="in-hint">
            {state.withdrawalMode === 'fixedRate'
              ? t('inputs:assumptions.sizingHintFixedRate')
              : t('inputs:assumptions.sizingHintAmortized')}
          </div>
        </div>
        <div className="in-row">
          <span>
            {t('inputs:assumptions.sequencing')}
            <InfoBtn info={INFO.withdrawalStrategy} />
          </span>
          <div
            className="withdrawal-strategy-mode"
            role="radiogroup"
            aria-label={t('inputs:assumptions.sequencing')}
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
          <div className="in-hint">{t('inputs:assumptions.sequencingHint')}</div>
        </div>
      </fieldset>
    </InputSection>
  )
}
