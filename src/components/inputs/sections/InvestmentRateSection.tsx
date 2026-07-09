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
      title="2. Investment rate"
      subtitle="how much of your net goes to investing"
      defaultOpen
    >
      <fieldset>
        <legend className="sr-only">2. Investment rate</legend>
        <NetSalaryBreakdown breakdown={breakdown} currency={currency} />
        <div className="sec-note">
          <span style={{ fontFamily: 'cursive', color: 'var(--ink-2)' }}>
            drag sliders — investment scales all pots together
          </span>
        </div>
        <div className="rate-head-3">
          <div className="rate-kpi rate-kpi-invest">
            <div className="rate-kpi-label">INVEST</div>
            <div className="rate-kpi-value num">
              {fmt.money(total, currency)}
              <span className="rate-kpi-sub">/mo</span>
            </div>
            <div className="rate-kpi-pct num">{(rate * 100).toFixed(1)}% of net</div>
          </div>
          <div className="rate-kpi rate-kpi-needs">
            <div className="rate-kpi-label">NECESSARY</div>
            <div className="rate-kpi-value num">{fmt.money(necessary, currency)}</div>
            <div className="rate-kpi-pct num">
              {((necessary / net) * 100 || 0).toFixed(1)}% of net
            </div>
          </div>
          {deficit > 0 ? (
            <div className="rate-kpi rate-kpi-deficit">
              <div className="rate-kpi-label">DEFICIT</div>
              <div className="rate-kpi-value num">
                {fmt.money(deficit, currency)}
                <span className="rate-kpi-sub">/mo</span>
              </div>
              <div className="rate-kpi-pct">you're spending more than you earn</div>
            </div>
          ) : (
            <div className="rate-kpi rate-kpi-spend">
              <div className="rate-kpi-label">DISCRETIONARY</div>
              <div className="rate-kpi-value num">{fmt.money(discretionary, currency)}</div>
              <div className="rate-kpi-pct num">
                {((discretionary / net) * 100 || 0).toFixed(1)}% of net
              </div>
            </div>
          )}
        </div>

        <div className="rate-slider-wrap">
          <div className="rate-slider-title">
            <span className="rate-slider-title-dot" style={{ background: 'var(--terracotta)' }} />
            Investment rate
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
            aria-label="Investment rate percent of net salary"
          />
          <div className="rate-slider-axis" aria-hidden>
            <span>0%</span>
            <span>15%</span>
            <span>30%</span>
            <span>45%</span>
            <span>60%</span>
          </div>
          <div className="rate-slider-axis-caption">% of net salary (all products combined)</div>
        </div>

        <div className="rate-slider-wrap">
          <div className="rate-slider-title">
            <span className="rate-slider-title-dot" style={{ background: 'var(--gray)' }} />
            Necessary expenses
            <span className="rate-slider-title-sub">rent, food, bills</span>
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
            aria-label="Necessary monthly expenses"
          />
          <div className="rate-slider-axis" aria-hidden>
            {[0, 0.25, 0.5, 0.75, 1].map((t, i) => (
              <span key={i}>{pctOfNetLabel(net, t * maxExp)}</span>
            ))}
          </div>
          <div className="rate-slider-axis-caption">
            % of net at each tick (slider is {currency.symbol}/mo; right end{' '}
            {fmt.money(maxExp, currency)})
          </div>
        </div>

        <div className="fi-target-row">
          <div className="fi-target-label">
            FI target
            <InfoBtn info={INFO.fi} />
          </div>
          <fieldset className="real-toggle">
            <legend className="sr-only">FI target baseline</legend>
            <button
              type="button"
              className={`rt-btn ${state.fiTargetMode === 'lifestyle' ? 'on' : ''}`}
              aria-pressed={state.fiTargetMode === 'lifestyle'}
              onClick={() => state.setField('fiTargetMode', 'lifestyle')}
            >
              Lifestyle
            </button>
            <button
              type="button"
              className={`rt-btn ${state.fiTargetMode === 'lean' ? 'on' : ''}`}
              aria-pressed={state.fiTargetMode === 'lean'}
              onClick={() => state.setField('fiTargetMode', 'lean')}
            >
              Lean
            </button>
          </fieldset>
        </div>
      </fieldset>
    </InputSection>
  )
}
