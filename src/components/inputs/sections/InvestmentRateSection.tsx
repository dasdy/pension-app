import { useTranslation } from 'react-i18next'
import { getCountry } from '../../../lib/countries'
import { necessaryExpensesSliderStep } from '../../../lib/countries/_macro'
import { fmt } from '../../../lib/format'
import { INFO } from '../../../lib/info'
import { buildSalaryBreakdown } from '../../../lib/salaryBreakdown'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../../store/useAppStore'
import { InfoBtn } from '../InfoBtn'
import { InputSection, type InputsLayout } from '../InputSection'
import { NetSalaryBreakdown } from './NetSalaryBreakdown'

const INVEST_SLIDER_STEP_PCT = 0.5

function pctOfNetLabel(net: number, kcAlongTrack: number): string {
  if (net <= 0) return '—'
  return `${Math.min(999, Math.round((kcAlongTrack / net) * 100))}%`
}

export function InvestmentRateSection({
  layout,
  net,
  total,
  rate,
  necessary,
  discretionary,
  deficit,
  maxExp,
  investPctSlider,
}: {
  layout: InputsLayout
  net: number
  total: number
  rate: number
  necessary: number
  discretionary: number
  deficit: number
  maxExp: number
  investPctSlider: number
}) {
  const { t } = useTranslation(['common', 'inputs'])
  const state = useAppStore(
    useShallow((s) => ({
      ...selectCountrySlice(s),
      setField: s.setField,
      setInvestmentRate: s.setInvestmentRate,
    })),
  )
  const country = getCountry(state.countryId)
  const currency = country.currency
  const necessaryStep = necessaryExpensesSliderStep(country.livingStandardsMonthly.modest)
  const breakdown = buildSalaryBreakdown(state, country)

  const handleInvestSlider = (raw: string) => {
    const v = parseFloat(raw)
    if (!Number.isFinite(v)) return
    state.setInvestmentRate(v / 100)
  }

  return (
    <InputSection
      layout={layout}
      title={t('inputs:investRate.title')}
      subtitle={t('inputs:investRate.subtitle')}
      defaultOpen
    >
      <fieldset>
        <legend className="sr-only">{t('inputs:investRate.title')}</legend>
        <NetSalaryBreakdown breakdown={breakdown} currency={currency} />
        <div className="sec-note">
          <span style={{ fontFamily: 'cursive', color: 'var(--ink-2)' }}>
            {t('inputs:investRate.dragHint')}
          </span>
        </div>
        <div className="rate-head-3">
          <div className="rate-kpi rate-kpi-invest">
            <div className="rate-kpi-label">{t('inputs:investRate.kpiInvest')}</div>
            <div className="rate-kpi-value num">
              {fmt.money(total, currency)}
              <span className="rate-kpi-sub">{t('units.perMonth')}</span>
            </div>
            <div className="rate-kpi-pct num">
              {t('inputs:investRate.pctOfNet', { pct: (rate * 100).toFixed(1) })}
            </div>
          </div>
          <div className="rate-kpi rate-kpi-needs">
            <div className="rate-kpi-label">{t('inputs:investRate.kpiNecessary')}</div>
            <div className="rate-kpi-value num">{fmt.money(necessary, currency)}</div>
            <div className="rate-kpi-pct num">
              {t('inputs:investRate.pctOfNet', {
                pct: ((necessary / net) * 100 || 0).toFixed(1),
              })}
            </div>
          </div>
          {deficit > 0 ? (
            <div className="rate-kpi rate-kpi-deficit">
              <div className="rate-kpi-label">{t('inputs:investRate.kpiDeficit')}</div>
              <div className="rate-kpi-value num">
                {fmt.money(deficit, currency)}
                <span className="rate-kpi-sub">{t('units.perMonth')}</span>
              </div>
              <div className="rate-kpi-pct">{t('inputs:investRate.overspending')}</div>
            </div>
          ) : (
            <div className="rate-kpi rate-kpi-spend">
              <div className="rate-kpi-label">{t('inputs:investRate.kpiDiscretionary')}</div>
              <div className="rate-kpi-value num">{fmt.money(discretionary, currency)}</div>
              <div className="rate-kpi-pct num">
                {t('inputs:investRate.pctOfNet', {
                  pct: ((discretionary / net) * 100 || 0).toFixed(1),
                })}
              </div>
            </div>
          )}
        </div>

        <div className="rate-slider-wrap">
          <div className="rate-slider-title">
            <span className="rate-slider-title-dot" style={{ background: 'var(--terracotta)' }} />
            {t('inputs:investRate.slider')}
            <InfoBtn info={INFO.investRate} />
          </div>
          <input
            type="range"
            className="rate-slider"
            min={0}
            max={60}
            step={INVEST_SLIDER_STEP_PCT}
            value={investPctSlider}
            onInput={(e) => handleInvestSlider((e.target as HTMLInputElement).value)}
            onChange={(e) => handleInvestSlider(e.target.value)}
            aria-label={t('inputs:investRate.sliderAria')}
          />
          <div className="rate-slider-axis" aria-hidden>
            <span>0%</span>
            <span>15%</span>
            <span>30%</span>
            <span>45%</span>
            <span>60%</span>
          </div>
          <div className="rate-slider-axis-caption">{t('inputs:investRate.sliderCaption')}</div>
        </div>

        <div className="rate-slider-wrap">
          <div className="rate-slider-title">
            <span className="rate-slider-title-dot" style={{ background: 'var(--gray)' }} />
            {t('inputs:investRate.necessary')}
            <span className="rate-slider-title-sub">{t('inputs:investRate.necessarySub')}</span>
            <InfoBtn info={INFO.necessary} />
          </div>
          <input
            type="range"
            className="rate-slider rate-slider-needs"
            min={0}
            max={maxExp}
            step={necessaryStep}
            value={state.necessaryExpenses}
            onInput={(e) =>
              state.setField(
                'necessaryExpenses',
                parseFloat((e.target as HTMLInputElement).value) || 0,
              )
            }
            onChange={(e) => state.setField('necessaryExpenses', parseFloat(e.target.value) || 0)}
            aria-label={t('inputs:investRate.necessaryAria')}
          />
          <div className="rate-slider-axis" aria-hidden>
            {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => (
              <span key={i}>{pctOfNetLabel(net, frac * maxExp)}</span>
            ))}
          </div>
          <div className="rate-slider-axis-caption">
            {t('inputs:investRate.necessaryCaption', {
              symbol: currency.symbol,
              max: fmt.money(maxExp, currency),
            })}
          </div>
        </div>

        <div className="fi-target-row">
          <div className="fi-target-label">
            {t('inputs:investRate.fiTarget')}
            <InfoBtn info={INFO.fi} />
          </div>
          <fieldset className="real-toggle">
            <legend className="sr-only">{t('inputs:investRate.fiBaseline')}</legend>
            <button
              type="button"
              className={`rt-btn ${state.fiTargetMode === 'lifestyle' ? 'on' : ''}`}
              aria-pressed={state.fiTargetMode === 'lifestyle'}
              onClick={() => state.setField('fiTargetMode', 'lifestyle')}
            >
              {t('inputs:investRate.lifestyle')}
            </button>
            <button
              type="button"
              className={`rt-btn ${state.fiTargetMode === 'lean' ? 'on' : ''}`}
              aria-pressed={state.fiTargetMode === 'lean'}
              onClick={() => state.setField('fiTargetMode', 'lean')}
            >
              {t('inputs:investRate.lean')}
            </button>
          </fieldset>
        </div>
      </fieldset>
    </InputSection>
  )
}
