import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import type { CurrencyDef, ProductDef } from '../../lib/countries/types'
import { fmt } from '../../lib/format'
import { INFO } from '../../lib/info'
import { effectiveReturnRate } from '../../lib/returns'
import type { ProductConfig } from '../../lib/types'
import { useAppStore } from '../../store/useAppStore'
import { InfoBtn } from './InfoBtn'
import { InputRow, NumInput, PctInput } from './NumInput'

const INVEST_SLIDER_STEP_PCT = 0.5
const NECESSARY_SLIDER_STEP_KC = 500

function pctOfNetLabel(net: number, kcAlongTrack: number): string {
  if (net <= 0) return '—'
  return `${Math.min(999, Math.round((kcAlongTrack / net) * 100))}%`
}

function ProductReturnFields({
  p,
  prod,
  currencySymbol,
  inflation,
  onSet,
}: {
  p: ProductDef
  prod: ProductConfig
  currencySymbol: string
  inflation: number
  onSet: <K extends keyof ProductConfig>(field: K, value: ProductConfig[K]) => void
}) {
  const supportsFx = p.returnModel === 'fxBlended'
  const fxActive = supportsFx && prod.returnModel === 'fxBlended'
  const fc = p.foreignCurrencyCode ?? 'USD'

  if (!supportsFx) {
    return (
      <InputRow label="Return" info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}>
        <PctInput value01={prod.returnRate} onChange={(v) => onSet('returnRate', v)} />
      </InputRow>
    )
  }

  const effectivePct = (effectiveReturnRate(prod, p, inflation) * 100).toFixed(1)

  return (
    <>
      <div className="product-return-mode" role="group" aria-label="Return modelling mode">
        <label className="product-return-mode-opt">
          <input
            type="radio"
            name={`return-mode-${p.key}`}
            checked={!fxActive}
            onChange={() => onSet('returnModel', 'simple')}
          />
          <span>Simple return</span>
        </label>
        <label className="product-return-mode-opt">
          <input
            type="radio"
            name={`return-mode-${p.key}`}
            checked={fxActive}
            onChange={() => onSet('returnModel', 'fxBlended')}
          />
          <span>FX-adjusted</span>
        </label>
      </div>
      {fxActive ? (
        <>
          <InputRow
            label={`Return (${fc})`}
            info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}
          >
            <PctInput value01={prod.assetReturn} onChange={(v) => onSet('assetReturn', v)} />
          </InputRow>
          <InputRow label="Link FX drift to inflation">
            <input
              type="checkbox"
              checked={prod.fxDriftLinked}
              onChange={(e) => onSet('fxDriftLinked', e.target.checked)}
              aria-label="Use inflation rate as UAH per USD drift"
            />
          </InputRow>
          {!prod.fxDriftLinked && (
            <InputRow label="UAH/USD drift">
              <PctInput value01={prod.fxDrift} onChange={(v) => onSet('fxDrift', v)} />
            </InputRow>
          )}
          <div className="product-effective-return num">
            Effective return in {currencySymbol}: {effectivePct}%
          </div>
        </>
      ) : (
        <InputRow label="Return" info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}>
          <PctInput value01={prod.returnRate} onChange={(v) => onSet('returnRate', v)} />
        </InputRow>
      )}
    </>
  )
}

function SalaryRow({
  salary,
  salaryMode,
  currencySymbol,
  currency,
  onSalaryChange,
  onModeChange,
}: {
  salary: number
  salaryMode: 'monthly' | 'yearly'
  currencySymbol: string
  currency: CurrencyDef
  onSalaryChange: (v: number) => void
  onModeChange: (m: 'monthly' | 'yearly') => void
}) {
  const isYearly = salaryMode === 'yearly'
  const displayValue = isYearly ? Math.round(salary * 12) : salary
  const step = isYearly ? 12000 : 1000
  const altLabel = isYearly ? 'monthly' : 'yearly'
  const altAmount = isYearly ? salary : Math.round(salary * 12)

  return (
    <div className="in-row salary-row">
      <div className="salary-row-left">
        <label>
          Gross salary
          <InfoBtn info={INFO.salary} />
        </label>
        <div className="real-toggle salary-period-toggle" role="group" aria-label="Salary period">
          <button
            type="button"
            className={`rt-btn ${!isYearly ? 'on' : ''}`}
            aria-pressed={!isYearly}
            onClick={() => onModeChange('monthly')}
          >
            /mo
          </button>
          <button
            type="button"
            className={`rt-btn ${isYearly ? 'on' : ''}`}
            aria-pressed={isYearly}
            onClick={() => onModeChange('yearly')}
          >
            /yr
          </button>
        </div>
      </div>
      <div className={isYearly ? 'salary-num-wide' : undefined}>
        <NumInput
          value={displayValue}
          onChange={(v) => onSalaryChange(isYearly ? Math.round(v / 12) : v)}
          step={step}
          min={0}
          suffix={currencySymbol}
        />
      </div>
      <div className="in-hint">
        gross <span className="num">{fmt.money(altAmount, currency)}</span> {altLabel}
      </div>
    </div>
  )
}

export function InputsPanel() {
  const state = useAppStore()
  const country = getCountry(state.countryId)
  const currency = country.currency
  const net = calc.netSalary(state, state.salary)
  const contractor = country.contractor
  const activeContractorMode =
    contractor && state.contractorMode
      ? (contractor.modes.find((m) => m.key === state.contractorMode) ?? null)
      : null
  const isContractor = activeContractorMode !== null
  const rawNote = activeContractorMode?.breakdownNote ?? country.payrollBreakdownNote
  const payrollNote = typeof rawNote === 'function' ? rawNote(state.salary) : rawNote
  const total = calc.totalMonthlyContrib(state)
  const rate = net > 0 ? total / net : 0
  const investPctRaw = net > 0 ? rate * 100 : 0
  const investPctSlider = Math.min(
    60,
    Math.round(investPctRaw / INVEST_SLIDER_STEP_PCT) * INVEST_SLIDER_STEP_PCT,
  )
  const necessary = Math.max(0, Math.min(state.necessaryExpenses, Math.max(0, net - total)))
  const discretionary = Math.max(0, net - total - necessary)
  const maxExp = Math.max(60000, Math.ceil(net / 5000) * 5000)
  const handleInvestSlider = (raw: string) => {
    const v = parseFloat(raw)
    if (!Number.isFinite(v)) return
    state.setInvestmentRate(v / 100)
  }

  const statePensionInfo = {
    title: INFO.statePension.title,
    body: INFO.statePension.body + ` Provider: <strong>${country.statePensionProvider}</strong>.`,
  }

  return (
    <div className="inputs-panel">
      <details className="sec" open>
        <summary>
          <span className="sec-title">1. About you</span>
          <span className="sec-caret">›</span>
        </summary>
        <div className="sec-body">
          <InputRow label="Current age" info={<InfoBtn info={INFO.lifeExp} />}>
            <NumInput
              value={state.currentAge}
              onChange={(v) => state.setField('currentAge', v)}
              step={1}
              min={18}
              max={80}
              suffix="yrs"
            />
          </InputRow>
          <InputRow label="Retirement age">
            <NumInput
              value={state.retireAge}
              onChange={(v) => state.setField('retireAge', v)}
              step={1}
              min={50}
              max={75}
              suffix="yrs"
            />
          </InputRow>
          <InputRow label="Life expectancy" info={<InfoBtn info={INFO.lifeExp} />}>
            <NumInput
              value={state.lifeExp}
              onChange={(v) => state.setField('lifeExp', v)}
              step={1}
              min={60}
              max={110}
              suffix="yrs"
            />
          </InputRow>
          <SalaryRow
            salary={state.salary}
            salaryMode={state.salaryMode}
            currencySymbol={currency.symbol}
            currency={currency}
            onSalaryChange={(v) => state.setField('salary', v)}
            onModeChange={(m) => state.setField('salaryMode', m)}
          />
          <div className="derived-net">
            <div className="derived-arrow-row">
              <span className="derived-arrow">↓</span>
              <span className="derived-arrow-label">after tax & insurance</span>
            </div>
            <div className="derived-main">
              <div>
                <div className="derived-title">Net salary</div>
                <div className="derived-sub">your take-home</div>
              </div>
              <div className="num derived-value">
                {fmt.money(net, currency)}
                <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 400 }}>/mo</span>
              </div>
            </div>
            <div className="derived-breakdown">{payrollNote}</div>
            {contractor && (
              <div className="derived-contractor">
                <label className="derived-contractor-toggle">
                  <input
                    type="checkbox"
                    checked={isContractor}
                    onChange={(e) =>
                      state.setField(
                        'contractorMode',
                        e.target.checked ? contractor.modes[0]!.key : null,
                      )
                    }
                    aria-label={contractor.checkboxLabel}
                  />
                  <span>{contractor.checkboxLabel}</span>
                </label>
                {isContractor && contractor.modes.length > 1 && (
                  <select
                    className="derived-contractor-select"
                    value={activeContractorMode!.key}
                    onChange={(e) => state.setField('contractorMode', e.target.value)}
                    aria-label="Individual contractor tax regime"
                  >
                    {contractor.modes.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>
          <InputRow label="Grow contributions with inflation" info={<InfoBtn info={INFO.scaleContributions} />}>
            <input
              type="checkbox"
              checked={state.scaleContributionsWithInflation}
              onChange={(e) => state.setField('scaleContributionsWithInflation', e.target.checked)}
              aria-label="Scale monthly contributions with inflation each year"
            />
          </InputRow>
          <InputRow
            label="Show salary rising with inflation (nominal benchmarks)"
            info={<InfoBtn info={INFO.scaleSalary} />}
          >
            <input
              type="checkbox"
              checked={state.scaleSalaryWithInflation}
              onChange={(e) => state.setField('scaleSalaryWithInflation', e.target.checked)}
              aria-label="Assume gross salary rises with inflation for charts and nominal replacement gauge"
            />
          </InputRow>
        </div>
      </details>

      <details className="sec" open>
        <summary>
          <span className="sec-title">2. Investment rate</span>
          <span className="sec-caret">›</span>
        </summary>
        <div className="sec-body">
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
              <div className="rate-kpi-pct num">{((necessary / net) * 100 || 0).toFixed(1)}% of net</div>
            </div>
            <div className="rate-kpi rate-kpi-spend">
              <div className="rate-kpi-label">DISCRETIONARY</div>
              <div className="rate-kpi-value num">{fmt.money(discretionary, currency)}</div>
              <div className="rate-kpi-pct num">{((discretionary / net) * 100 || 0).toFixed(1)}% of net</div>
            </div>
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
              step={NECESSARY_SLIDER_STEP_KC}
              value={state.necessaryExpenses}
              onInput={(e) =>
                state.setField(
                  'necessaryExpenses',
                  parseFloat((e.target as HTMLInputElement).value) || 0,
                )
              }
              onChange={(e) =>
                state.setField('necessaryExpenses', parseFloat(e.target.value) || 0)
              }
              aria-label="Necessary monthly expenses"
            />
            <div className="rate-slider-axis" aria-hidden>
              {[0, 0.25, 0.5, 0.75, 1].map((t, i) => (
                <span key={i}>{pctOfNetLabel(net, t * maxExp)}</span>
              ))}
            </div>
            <div className="rate-slider-axis-caption">
              % of net at each tick (slider is {currency.symbol}/mo; right end {fmt.money(maxExp, currency)})
            </div>
          </div>
        </div>
      </details>

      <details className="sec" open>
        <summary>
          <span className="sec-title">3. Monthly contributions</span>
          <span className="sec-caret">›</span>
        </summary>
        <div className="sec-body">
          {country.products.map((p) => {
            const prod = state.products[p.key]
            if (!prod) return null
            return (
              <div
                key={p.key}
                className="product-row"
                style={{ ['--accent' as string]: p.accent }}
              >
                <div className="product-head">
                  <span className="dot" />
                  <span className="pname">{p.name}</span>
                  <InfoBtn info={p.info} />
                </div>
                <div className="product-grid">
                  <InputRow label="Monthly">
                    <NumInput
                      value={prod.monthly}
                      onChange={(v) => state.setProduct(p.key, 'monthly', v)}
                      step={100}
                      min={0}
                      suffix={currency.symbol}
                    />
                  </InputRow>
                  <ProductReturnFields
                    p={p}
                    prod={prod}
                    currencySymbol={currency.symbol}
                    inflation={state.inflation}
                    onSet={(field, value) => state.setProduct(p.key, field, value)}
                  />
                  <InputRow
                    label="Withdraw tax"
                    info={<InfoBtn info={p.infoWithdrawTax ?? INFO.withdrawTax} />}
                  >
                    <PctInput
                      value01={prod.taxRate}
                      onChange={(v) => state.setProduct(p.key, 'taxRate', v)}
                    />
                  </InputRow>
                </div>
                <div className="product-note">{p.note}</div>
              </div>
            )
          })}
        </div>
      </details>

      <details className="sec">
        <summary>
          <span className="sec-title">4. State pension</span>
          <span className="sec-caret">›</span>
        </summary>
        <div className="sec-body">
          <InputRow
            label={`Estimated monthly ${country.statePensionLabel}`}
            hint="in today's money"
            info={<InfoBtn info={statePensionInfo} />}
          >
            <NumInput
              value={state.statePension}
              onChange={(v) => state.setField('statePension', v)}
              step={500}
              min={0}
              suffix={currency.symbol}
            />
          </InputRow>
        </div>
      </details>

      <details className="sec">
        <summary>
          <span className="sec-title">5. Assumptions</span>
          <span className="sec-caret">›</span>
        </summary>
        <div className="sec-body">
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
            <PctInput
              value01={state.inflation}
              onChange={(v) => state.setField('inflation', v)}
            />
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
              aria-label="Model inflation volatility with AR(1) in Monte Carlo and conservative rate in deterministic projections"
            />
          </InputRow>
          <InputRow label="Return during retirement" info={<InfoBtn info={INFO.retirementReturn} />}>
            <PctInput
              value01={state.retirementReturn}
              onChange={(v) => state.setField('retirementReturn', v)}
            />
          </InputRow>
        </div>
      </details>
    </div>
  )
}
