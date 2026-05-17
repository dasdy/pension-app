import { useMemo } from 'react'
import { EChart } from '../components/charts/EChart'
import { LifeRoadmap } from '../components/charts/LifeRoadmap'
import { MoneyFlowSankey } from '../components/charts/MoneyFlowSankey'
import {
  compoundWedgeOption,
  contributionsPieOption,
  livingStandardGaugeOption,
  monteCarloOption,
  replacementGaugeOption,
  retirementFvPieOption,
  stackedPortfolioOption,
} from '../components/charts/chartOptions'
import { GlossaryLink } from '../components/GlossaryLink'
import { ChartCard } from '../components/layout/ChartCard'
import { InputsPanel } from '../components/inputs/InputsPanel'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { calc, cloneAppState } from '../lib/calc'
import { getCountry } from '../lib/countries'
import { cumulativeInflationFactor } from '../lib/inflation'
import { fmt } from '../lib/format'
import { CRISIS_PRESETS, runMonteCarlo } from '../lib/monteCarlo'
import { pickAppState, useAppStore } from '../store/useAppStore'
import type { AppState, CrisisType, Summary, TornadoMode } from '../lib/types'

/**
 * Tornado layout: left column (dLo) = downside, right (dHi) = upside. Asymmetric rows that only
 * compare to baseline must put a negative delta on the left and a positive delta on the right.
 */
function balanceTornadoSingleSidedDeltas(dHi: number, dLo: number): { dHi: number; dLo: number } {
  const eps = 1e-9
  const hasHi = Math.abs(dHi) >= eps
  const hasLo = Math.abs(dLo) >= eps
  if (hasHi && !hasLo) {
    if (dHi < 0) return { dHi: 0, dLo: dHi }
    return { dHi, dLo }
  }
  if (hasLo && !hasHi) {
    if (dLo > 0) return { dHi: dLo, dLo: 0 }
    return { dHi, dLo }
  }
  return { dHi, dLo }
}

function IncomeWaterfall({ appState, summary }: { appState: AppState; summary: Summary }) {
  const currency = getCountry(appState.countryId).currency
  const state = appState
  const real = state.realMode
  const country = getCountry(state.countryId)
  const gross = real
    ? summary.monthlyGrossNom /
      cumulativeInflationFactor(state, country, summary.yearsToRetire)
    : summary.monthlyGrossNom
  const net = real ? summary.afterTaxReal : summary.afterTaxNom
  const tax = Math.max(0, gross - net)
  const statep = real ? summary.stateReal : summary.stateNom
  const total = net + statep
  const max = Math.max(gross, total, 1)

  const rows = [
    { label: 'Gross monthly draw', value: gross, color: 'var(--terracotta)' },
    { label: 'Income tax', value: tax, color: 'var(--warn)', subtract: true },
    { label: 'Net from portfolio', value: net, color: 'var(--terracotta)' },
    { label: 'State pension', value: statep, color: 'var(--blue)', add: true },
    { label: 'Total / month', value: total, color: 'var(--sage)', bold: true },
  ]

  return (
    <div className="waterfall-rows">
      {rows.map((r) => {
        const w = (Math.abs(r.value) / max) * 100
        const sign = r.subtract ? '−' : r.add ? '+' : ''
        return (
          <div key={r.label} className="waterfall-row">
            <div style={{ color: r.bold ? 'var(--ink)' : 'var(--ink-2)', fontWeight: r.bold ? 600 : 400 }}>
              {r.label}
            </div>
            <div className="waterfall-bar-track">
              <div
                className="waterfall-bar-fill"
                style={{ width: `${w}%`, background: r.color, opacity: r.subtract ? 0.4 : 0.85 }}
              />
            </div>
            <div className="num" style={{ textAlign: 'right', fontWeight: r.bold ? 600 : 500 }}>
              {sign}
              {fmt.moneyShort(Math.abs(r.value), currency)}
            </div>
          </div>
        )
      })}
      <div
        style={{
          fontSize: 11,
          color: 'var(--muted)',
          marginTop: 12,
          fontStyle: 'italic',
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <span>{real ? `in today's ${currency.symbol}` : `in future ${currency.symbol} at retirement`}</span>
        <span>{((statep / Math.max(total, 1)) * 100).toFixed(0)}% of income from the state</span>
      </div>
    </div>
  )
}

function SensitivityTornado({
  appState,
  baseSum,
  tornadoMode,
  setTornadoMode,
}: {
  appState: AppState
  baseSum: Summary
  tornadoMode: TornadoMode
  setTornadoMode: (mode: TornadoMode) => void
}) {
  const currency = getCountry(appState.countryId).currency
  const pickValue = (sm: Summary) => {
    if (tornadoMode === 'pension') {
      return appState.realMode ? sm.afterTaxReal + sm.stateReal : sm.totalMonthlyNom
    }
    return appState.realMode ? sm.portfolioReal : sm.portfolioNom
  }
  const baseValue = pickValue(baseSum)

  const sim = (modFn: (s: AppState) => void) => {
    const s = cloneAppState(appState)
    modFn(s)
    return pickValue(calc.summary(s))
  }

  const tests = [
    {
      label: 'Retire later / earlier',
      hi: sim((s) => {
        s.retireAge = Math.min(s.lifeExp - 1, s.retireAge + 2)
      }),
      hiLab: '+2 years',
      lo: sim((s) => {
        s.retireAge = Math.max(s.currentAge + 1, s.retireAge - 2)
      }),
      loLab: '−2 years',
    },
    {
      label: 'Investment return ±1%/yr',
      hi: sim((s) => {
        const country = getCountry(s.countryId)
        for (const p of country.products) {
          const row = s.products[p.key]
          if (row.returnModel === 'fxBlended' && p.returnModel === 'fxBlended') {
            row.assetReturn += 0.01
          } else {
            row.returnRate += 0.01
          }
        }
      }),
      hiLab: '+1%',
      lo: sim((s) => {
        const country = getCountry(s.countryId)
        for (const p of country.products) {
          const row = s.products[p.key]
          if (row.returnModel === 'fxBlended' && p.returnModel === 'fxBlended') {
            row.assetReturn = Math.max(0, row.assetReturn - 0.01)
          } else {
            row.returnRate = Math.max(0, row.returnRate - 0.01)
          }
        }
      }),
      loLab: '−1%',
    },
    {
      label: 'Monthly contributions ±25%',
      hi: sim((s) => {
        for (const k of Object.keys(s.products)) {
          s.products[k].monthly *= 1.25
        }
      }),
      hiLab: '+25%',
      lo: sim((s) => {
        for (const k of Object.keys(s.products)) {
          s.products[k].monthly *= 0.75
        }
      }),
      loLab: '−25%',
    },
    {
      label: 'Start saving 5 years earlier / later',
      hi: sim((s) => {
        s.currentAge = Math.max(18, s.currentAge - 5)
      }),
      hiLab: '−5 yrs',
      lo: sim((s) => {
        s.currentAge = Math.min(s.retireAge - 1, s.currentAge + 5)
      }),
      loLab: '+5 yrs',
    },
    {
      label: 'Inflation ±1%',
      hi: sim((s) => {
        s.inflation = Math.max(0, s.inflation - 0.01)
      }),
      hiLab: 'lower infl.',
      lo: sim((s) => {
        s.inflation += 0.01
      }),
      loLab: 'higher infl.',
    },
    {
      label: appState.scaleContributionsWithInflation
        ? 'Hold contributions flat (vs inflation-linked)'
        : 'Grow contributions with inflation (vs flat nominal)',
      hi: sim((s) => {
        s.scaleContributionsWithInflation = !appState.scaleContributionsWithInflation
      }),
      hiLab: 'opposite',
      lo: sim(() => {}),
      loLab: 'baseline',
    },
  ].map((t) => {
    const dHiRaw = t.hi - baseValue
    const dLoRaw = t.lo - baseValue
    const { dHi, dLo } = balanceTornadoSingleSidedDeltas(dHiRaw, dLoRaw)
    return { ...t, dHi, dLo }
  })

  // Inflation-volatility row (real mode only): compares the MC 5th-percentile real
  // portfolio at retirement under σ = 0 vs σ = 2× the country default, both vs the
  // MC baseline at the country's default σ. Other rows' deltas are vs the deterministic
  // baseline, so we render this row's bars on their own MC-p5 scale.
  const countryProfile = getCountry(appState.countryId)
  const defaultInflSigma = countryProfile.inflationVolatility?.sigma ?? 0
  const showInflationVolRow =
    appState.realMode && appState.modelInflationVolatility && defaultInflSigma > 0
  let inflationVolRow: (typeof tests)[number] | null = null
  if (showInflationVolRow) {
    const mcDefault = runMonteCarlo(appState)
    const mcLowSigma = runMonteCarlo(appState, { inflationSigma: 0 })
    const mcHighSigma = runMonteCarlo(appState, { inflationSigma: defaultInflSigma * 2 })
    const lastIdx = mcDefault.bands.length - 1
    // For the pension metric we scale the portfolio-derived income linearly; state pension is fixed.
    const toMetric = (portfolioReal: number) => {
      if (tornadoMode === 'portfolio') return portfolioReal
      const baseP = baseSum.portfolioReal
      if (baseP <= 0) return baseSum.stateReal
      return baseSum.afterTaxReal * (portfolioReal / baseP) + baseSum.stateReal
    }
    const baselineP5 = toMetric(mcDefault.bands[lastIdx].p05)
    const lowP5 = toMetric(mcLowSigma.bands[lastIdx].p05)
    const highP5 = toMetric(mcHighSigma.bands[lastIdx].p05)
    inflationVolRow = {
      label: `Inflation σ (off / ×2) — downside p5`,
      hi: lowP5,
      hiLab: 'σ = 0',
      lo: highP5,
      loLab: `σ = ${(defaultInflSigma * 200).toFixed(1)}%`,
      dHi: lowP5 - baselineP5,
      dLo: highP5 - baselineP5,
    }
  }
  const allTests = inflationVolRow ? [...tests, inflationVolRow] : tests

  // Fixed lever order: impact-based sorting would reshuffle rows when toggling portfolio vs monthly
  // pension because sensitivities rank differently by outcome metric.
  const maxAbs = Math.max(1, ...allTests.flatMap((t) => [Math.abs(t.dHi), Math.abs(t.dLo)]))
  const fmtDelta = (v: number) => {
    const sign = v >= 0 ? '+' : '−'
    return sign + (tornadoMode === 'pension' ? fmt.money(Math.abs(v), currency) : fmt.moneyShort(Math.abs(v), currency))
  }

  return (
    <div>
      <div className="tornado-header">
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>Compare against:</span>
        <div className="real-toggle" role="group">
          <button
            type="button"
            className={`rt-btn ${tornadoMode === 'portfolio' ? 'on' : ''}`}
            aria-pressed={tornadoMode === 'portfolio'}
            onClick={() => setTornadoMode('portfolio')}
          >
            Portfolio at retirement
          </button>
          <button
            type="button"
            className={`rt-btn ${tornadoMode === 'pension' ? 'on' : ''}`}
            aria-pressed={tornadoMode === 'pension'}
            onClick={() => setTornadoMode('pension')}
          >
            Monthly pension
          </button>
        </div>
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>
        Baseline:{' '}
        <span className="num" style={{ color: 'var(--ink)', fontWeight: 600 }}>
          {tornadoMode === 'pension' ? fmt.money(baseValue, currency) + '/mo' : fmt.moneyShort(baseValue, currency)}
        </span>
      </div>
      {allTests.map((t) => {
        const wHi = (Math.abs(t.dHi) / maxAbs) * 100
        const wLo = (Math.abs(t.dLo) / maxAbs) * 100
        return (
          <div key={t.label} className="tornado-row">
            <div style={{ textAlign: 'right', fontWeight: 500 }}>{t.label}</div>
            <div className="tornado-half left">
              <div
                className="tornado-bar"
                style={{
                  right: 0,
                  width: `${wLo}%`,
                  background: t.dLo >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                }}
              />
              <span className="num" style={{ position: 'absolute', right: 6, fontSize: 10 }}>
                {fmtDelta(t.dLo)}
              </span>
            </div>
            <div className="tornado-half">
              <div
                className="tornado-bar"
                style={{
                  left: 0,
                  width: `${wHi}%`,
                  background: t.dHi >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                }}
              />
              <span className="num" style={{ position: 'absolute', left: 6, fontSize: 10 }}>
                {fmtDelta(t.dHi)}
              </span>
            </div>
          </div>
        )
      })}
      <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 16, lineHeight: 1.45 }}>
        The inflation-linked contribution row compares your current setting to the opposite assumption
        (portfolio / monthly pension deltas). Salary path contrasts are in nominal mode below — those
        change the replacement-rate benchmark, not the simulated pot.
        {showInflationVolRow && (
          <>
            {' '}The last row uses the Monte Carlo 5th-percentile real outcome as its metric
            (everything above is deterministic), so its bars compare downside risk under different
            inflation-volatility assumptions for this country.
          </>
        )}
      </p>
      <ReplacementSalarySensitivity appState={appState} baseSum={baseSum} />
    </div>
  )
}

function ReplacementSalarySensitivity({
  appState,
  baseSum,
}: {
  appState: AppState
  baseSum: Summary
}) {
  if (appState.realMode) return null

  const baselineR = calc.replacementRatio(appState, baseSum)
  const altSt = cloneAppState(appState)
  altSt.scaleSalaryWithInflation = !appState.scaleSalaryWithInflation
  const altSum = calc.summary(altSt)
  const altR = calc.replacementRatio(altSt, altSum)

  const { dHi, dLo } = balanceTornadoSingleSidedDeltas(altR - baselineR, 0)
  const maxAbs = Math.max(0.5, Math.abs(dHi), Math.abs(dLo))

  const fmtDeltaPp = (v: number) => {
    const sign = v >= 0 ? '+' : '−'
    return `${sign}${(Math.abs(v) * 100).toFixed(1)} pp`
  }

  const label = appState.scaleSalaryWithInflation
    ? 'Flat nominal salary path (vs inflation-tracked)'
    : 'Salary tracks inflation (vs flat nominal net)'

  const wHi = (Math.abs(dHi) / maxAbs) * 100
  const wLo = (Math.abs(dLo) / maxAbs) * 100

  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 10 }}>
        Replacement-rate sensitivity · nominal mode
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>
        Baseline replacement:{' '}
        <span className="num" style={{ fontWeight: 600, color: 'var(--ink)' }}>
          {(baselineR * 100).toFixed(0)}%
        </span>
      </div>
      <div className="tornado-row">
        <div style={{ textAlign: 'right', fontWeight: 500 }}>{label}</div>
        <div className="tornado-half left">
          <div
            className="tornado-bar"
            style={{
              right: 0,
              width: `${wLo}%`,
              background: dLo >= 0 ? 'var(--sage)' : 'var(--terracotta)',
            }}
          />
          <span className="num" style={{ position: 'absolute', right: 6, fontSize: 10 }}>
            {fmtDeltaPp(dLo)}
          </span>
        </div>
        <div className="tornado-half">
          <div
            className="tornado-bar"
            style={{
              left: 0,
              width: `${wHi}%`,
              background: dHi >= 0 ? 'var(--sage)' : 'var(--terracotta)',
            }}
          />
          <span className="num" style={{ position: 'absolute', left: 6, fontSize: 10 }}>
            {fmtDeltaPp(dHi)}
          </span>
        </div>
      </div>
    </div>
  )
}

function CrisisPanel({ mc }: { mc: ReturnType<typeof runMonteCarlo> }) {
  const state = useAppStore()
  const currency = getCountry(state.countryId).currency
  const crisis = state.mcCrisis
  const preset = CRISIS_PRESETS[crisis.type]
  const minAge = state.currentAge + 1
  const maxAge = state.retireAge - preset.shocks.length
  let crisisNote: string | null = null
  if (crisis.enabled) {
    const y0 = mc.crisisStartY
    const a0 = state.currentAge + y0
    const a1 = state.currentAge + y0 + preset.shocks.length - 1
    crisisNote = `Forced returns at ages ${a0}–${a1} replace the random draw in those years.`
  }

  return (
    <div className="crisis-panel">
      <div className="crisis-head">
        <div>
          <div className="crisis-title">What if a crisis hits before retirement?</div>
          <div className="crisis-sub">Force a specific market shock into the simulation</div>
        </div>
        <button
          type="button"
          className={`crisis-toggle ${crisis.enabled ? 'on' : ''}`}
          onClick={() => state.setMcCrisis({ enabled: !crisis.enabled })}
        >
          <span>{crisis.enabled ? 'Crisis ON' : 'Crisis OFF'}</span>
          <span className="crisis-switch" />
        </button>
      </div>
      <div className={`crisis-controls ${crisis.enabled ? '' : 'hidden'}`}>
        <div className="crisis-field">
          <label>Scenario</label>
          <select
            className="crisis-select"
            value={crisis.type}
            onChange={(e) => state.setMcCrisis({ type: e.target.value as CrisisType })}
          >
            {Object.entries(CRISIS_PRESETS).map(([key, v]) => (
              <option key={key} value={key}>
                {v.label} — {v.summary}
              </option>
            ))}
          </select>
        </div>
        <div className="crisis-field">
          <label>Hits at age</label>
          <div className="crisis-age-row">
            <input
              type="range"
              className="rate-slider"
              min={minAge}
              max={maxAge}
              value={crisis.age}
              onChange={(e) => state.setMcCrisis({ age: parseInt(e.target.value, 10) })}
            />
            <span className="crisis-age-val num">age {crisis.age}</span>
          </div>
        </div>
      </div>
      {crisis.enabled && (
        <div className="crisis-note">
          Showing <strong>{preset.label}</strong>: {preset.summary}
        </div>
      )}
      <div className="mc-meta" style={{ marginTop: 12 }}>
        <div className="mc-meta-col">
          <h5>Varied across paths</h5>
          <ul>
            <li>
              One pooled portfolio: each year draws a return ~ N(
              <span className="num">{(mc.avgReturn * 100).toFixed(1)}%</span>,{' '}
              <span className="num">{(mc.sd * 100).toFixed(1)}%</span>), then growth + annual
              contribution compound.
            </li>
            <li>
              {state.modelInflationVolatility && mc.inflationSigma > 0 ? (
                <>
                  Inflation follows an <GlossaryLink term="ar1">AR(1)</GlossaryLink> process around your{' '}
                  <span className="num">{(state.inflation * 100).toFixed(2)}%</span> mean (
                  <GlossaryLink term="sigma">σ</GlossaryLink> ={' '}
                  <span className="num">{(mc.inflationSigma * 100).toFixed(1)}%</span>, persistence{' '}
                  <GlossaryLink term="rho">ρ</GlossaryLink> ={' '}
                  <span className="num">{mc.inflationPersistence.toFixed(2)}</span>) — so each path has
                  its own price level. In “Real” mode bands are deflated by each path's own cumulative
                  inflation, not a single deterministic deflator. Deterministic charts use a conservative
                  rate (mean + 0.5σ) when volatility is enabled in Assumptions.
                </>
              ) : (
                <>
                  Inflation is fixed at your{' '}
                  <span className="num">{(state.inflation * 100).toFixed(2)}%</span> assumption on every
                  path (volatility off in Assumptions). In “Real” mode bands use that same cumulative
                  deflator on all paths.
                </>
              )}
            </li>
            <li>
              Chart x-axis is <strong>accumulation only</strong> (today through retirement age).
            </li>
            {crisisNote && <li>{crisisNote}</li>}
          </ul>
        </div>
        <div className="mc-meta-col">
          <h5>Held fixed</h5>
          <ul>
            <li>
              Total yearly contribution
              {state.scaleContributionsWithInflation ? (
                <>
                  : steps up each year with that path's inflation (deterministic projection uses the
                  mean). Year 1{' '}
                  <span className="num">{fmt.moneyShort(mc.annualContrib, currency)}</span>/yr;
                  mean-path final accumulation year{' '}
                  <span className="num">{fmt.moneyShort(mc.annualContribLastYear, currency)}</span>/yr.
                </>
              ) : (
                <>
                  {' '}
                  held at <span className="num">{fmt.moneyShort(mc.annualContrib, currency)}</span>/yr (
                  {fmt.moneyShort(mc.annualContrib / 12, currency)}/mo equivalent).
                </>
              )}
            </li>
            <li>
              Horizon: <span className="num">{mc.years}</span> years to retirement;{' '}
              <span className="num">{mc.N}</span> paths
            </li>
            <li>Per-product allocation is not modeled — one combined balance</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export function VisualsView() {
  const state = useAppStore()
  const country = getCountry(state.countryId)
  const currency = country.currency
  const appState = useMemo(() => pickAppState(state), [state])
  const debouncedAppState = useDebouncedValue(appState, 150)
  const setTornadoMode = useAppStore((s) => s.setTornadoMode)
  const tornadoMode = useAppStore((s) => s.tornadoMode)
  const summary = useMemo(() => calc.summary(appState), [appState])
  const picked = useMemo(() => calc.pick(appState, summary), [appState, summary])
  const stackedPortfolioChartOption = useMemo(
    () => stackedPortfolioOption(appState, picked),
    [appState, picked],
  )
  const mc = useMemo(() => runMonteCarlo(debouncedAppState), [debouncedAppState])

  const baselineNet = calc.baselineNetForReplacement(appState, summary)
  const retIncome = calc.retirementIncomeForRatio(appState, summary)
  const ratio = calc.replacementRatio(appState, summary)

  const bandsInfl = appState.realMode
    ? 1
    : cumulativeInflationFactor(appState, country, summary.yearsToRetire)
  const bands = country.livingStandardsMonthly
  const lsModest = bands.modest * bandsInfl
  const lsMiddle = bands.middle * bandsInfl
  const lsComfort = bands.comfortable * bandsInfl

  return (
    <div className="view-wrap view-grid">
      <aside className="view-col-scroll">
        <div className="panel-title-wrap">
          <div className="panel-title">Your inputs</div>
          <div className="panel-sub">every chart updates live</div>
        </div>
        <InputsPanel />
      </aside>

      <main className="view-col-scroll col gap-4">
        <section
          className="card card-pad"
          style={{
            borderColor: 'var(--hair-2)',
            background: 'linear-gradient(180deg, var(--bg-2), var(--paper))',
          }}
        >
          <div style={{ marginBottom: 12 }}>
            <div className="kpi-label">Different ways to look at the same plan</div>
            <div style={{ fontSize: 18, fontWeight: 600, marginTop: 4 }}>
              Eleven views, one plan.
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
              Each chart answers a different question your future self is asking — scroll down to
              walk through them.
            </div>
          </div>
          <div
            style={{
              fontSize: 12,
              color: 'var(--muted)',
              lineHeight: 1.5,
              borderTop: '1px dashed var(--hair)',
              paddingTop: 12,
              marginBottom: 10,
            }}
          >
            <strong style={{ color: 'var(--ink-2)' }}>What you'll find below</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
              <li>
                <strong style={{ color: 'var(--ink)' }}>The shape of your life</strong> — a roadmap of
                the accumulation and drawdown phases on a single timeline.
              </li>
              <li>
                <strong style={{ color: 'var(--ink)' }}>Composition</strong> — two pies (where today's
                contributions go vs. what each product is worth at retirement) and a Sankey that
                follows {currency.symbol} from salary through products to retirement income.
              </li>
              <li>
                <strong style={{ color: 'var(--ink)' }}>Accumulation</strong> — a stacked portfolio
                chart over your lifetime and a compound-growth wedge that splits the final pot into
                contributions vs. interest.
              </li>
              <li>
                <strong style={{ color: 'var(--ink)' }}>Adequacy</strong> — replacement-rate gauge,
                a {country.name} living-standards band, and an income waterfall showing how the
                monthly cheque actually arrives net of tax.
              </li>
              <li>
                <strong style={{ color: 'var(--ink)' }}>Risk &amp; levers</strong> — a{' '}
                <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink> fan (200 paths, optional
                crisis windows) and a tornado that ranks which input moves your outcome most.
              </li>
            </ul>
            <div style={{ marginTop: 10 }}>
              <strong style={{ color: 'var(--ink-2)' }}>What varies in simulations</strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                <li>
                  <strong style={{ color: 'var(--ink)' }}>
                    <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink>
                  </strong>{' '}
                  rolls a new random annual return each year around your weighted-average product
                  return until retirement; optional crisis years use fixed shocks instead.
                </li>
                <li>
                  <strong style={{ color: 'var(--ink)' }}>Tornado sensitivity</strong> moves one lever
                  per row with everything else at baseline, and can contrast your inflation-linked
                  contribution vs salary assumptions where relevant.
                </li>
                <li>
                  <strong style={{ color: 'var(--ink)' }}>Other charts</strong> are deterministic:
                  they use the assumptions you typed in unless you move a slider yourself.
                </li>
              </ul>
            </div>
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'Caveat, cursive', color: 'var(--ink)' }}>
            {appState.realMode ? `shown in today's ${currency.symbol} →` : `shown in future ${currency.symbol} →`}
          </div>
        </section>

        <ChartCard
          title="Where are you on the road?"
          subtitle="Your financial life as a horizontal track — accumulating, then drawing down."
        >
          <LifeRoadmap state={appState} summary={summary} />
        </ChartCard>

        <div className="chart-split-two">
          <ChartCard
            title="Where does your monthly investment go?"
            subtitle={`Per-product split of your monthly ${currency.symbol} contributions. State bonuses are added on top, not shown in the slices.`}
          >
            <EChart
              option={contributionsPieOption(appState)}
              height={280}
              ariaLabel="Contributions pie"
            />
          </ChartCard>

          <ChartCard
            title="By product at retirement"
            subtitle={`Per-product split of your projected retirement balance (${appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`})`}
          >
            <EChart
              option={retirementFvPieOption(appState, picked)}
              height={280}
              ariaLabel="Projected retirement balance by product"
            />
          </ChartCard>
        </div>

        <ChartCard
          title="Portfolio over your lifetime"
          subtitle="Stacked balances (left axis) and accumulation flows: avg. monthly invested + gross salary (right axis)."
        >
          <EChart
            option={stackedPortfolioChartOption}
            height={320}
            ariaLabel="Stacked portfolio by age"
          />
        </ChartCard>

        <ChartCard
          title="How much of your retirement pot is just growth?"
          subtitle="Contributions sit at the bottom; everything above is compound interest doing its job."
        >
          <EChart option={compoundWedgeOption(appState, picked)} height={340} ariaLabel="Compound wedge" />
        </ChartCard>

        <ChartCard
          title="What if markets misbehave?"
          subtitle="200 simulated futures with realistic year-to-year volatility — the bands show where you probably land."
        >
          <EChart
            option={monteCarloOption(appState, mc.bands, summary)}
            height={340}
            ariaLabel="Monte Carlo fan chart"
          />
          <CrisisPanel mc={mc} />
        </ChartCard>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(260px, 0.9fr) 1.4fr',
            gap: 16,
          }}
        >
          <ChartCard
            title="Will it actually be enough?"
            subtitle={
              appState.realMode
                ? "Replacement rate: % of today's net salary that your retirement income covers."
                : appState.scaleSalaryWithInflation
                  ? `Replacement rate: retirement income vs estimated net salary at retirement (future ${currency.symbol}).`
                  : `Replacement rate: retirement income vs flat nominal salary (net unchanged in nominal ${currency.symbol}).`
            }
          >
            <EChart option={replacementGaugeOption(ratio)} height={220} ariaLabel="Replacement gauge" />
            <div className="gauge-verdict">
              <span
                className={`pill ${
                  ratio < 0.4 ? 'pill-bad' : ratio < 0.65 ? 'pill-warn' : ratio < 0.85 ? 'pill-good' : 'pill-info'
                }`}
              >
                {ratio < 0.4
                  ? 'tight — boost contributions'
                  : ratio < 0.65
                    ? 'workable, room to grow'
                    : ratio < 0.85
                      ? 'comfortable retirement'
                      : "matching today's lifestyle"}
              </span>
            </div>
            <div className="gauge-footer">
              <div style={{ textAlign: 'center' }}>
                <div style={{ color: 'var(--muted)', fontSize: 10 }}>
                  {appState.realMode
                    ? "TODAY'S NET"
                    : appState.scaleSalaryWithInflation
                      ? 'NET @ RETIREMENT'
                      : 'NET (flat nominal)'}
                </div>
                <div className="num" style={{ fontWeight: 600 }}>
                  {fmt.moneyShort(baselineNet, currency)}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ color: 'var(--muted)', fontSize: 10 }}>RETIREMENT</div>
                <div className="num" style={{ fontWeight: 600 }}>
                  {fmt.moneyShort(retIncome, currency)}
                </div>
              </div>
            </div>
          </ChartCard>

          <ChartCard
            title={`How does that compare to ${country.name} living standards?`}
            subtitle={
              appState.realMode
                ? `Rough net monthly bands for a single person (today's ${currency.symbol}): tight near typical pension, green ≈ median wage territory, blue ≈ comfortable.`
                : 'Same bands escalated to retirement year with your inflation assumption — comparable to the future total above.'
            }
          >
            <EChart
              option={livingStandardGaugeOption(retIncome, appState, summary.yearsToRetire)}
              height={220}
              ariaLabel="Retirement income on living-standard gauge"
            />
            <div
              className="gauge-footer"
              style={{
                marginTop: 8,
                fontSize: 11,
                color: 'var(--muted)',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <span>≈ under {fmt.moneyShort(lsModest, currency)} tight</span>
              <span>
                {fmt.moneyShort(lsModest, currency)} – {fmt.moneyShort(lsMiddle, currency)} modest
              </span>
              <span>
                {fmt.moneyShort(lsMiddle, currency)} – {fmt.moneyShort(lsComfort, currency)} middle
              </span>
              <span>{fmt.moneyShort(lsComfort, currency)}+ comfortable</span>
            </div>
          </ChartCard>

          <div style={{ gridColumn: '1 / -1' }}>
            <ChartCard
              title="Where does the monthly cheque come from?"
              subtitle="Income waterfall: gross draw → tax → + state pension → take-home."
            >
              <IncomeWaterfall appState={appState} summary={summary} />
            </ChartCard>
          </div>
        </div>

        <ChartCard
          title="Follow the money"
          subtitle={`Salary → products → retirement income. Flow widths reflect monthly ${currency.symbol}; product labels show totals in and FV at retirement.`}
        >
          <MoneyFlowSankey state={appState} summary={summary} />
        </ChartCard>

        <ChartCard
          title="Which lever moves things most?"
          subtitle="Each row: what happens if one input shifts, holding everything else constant."
        >
          <SensitivityTornado
            appState={appState}
            baseSum={summary}
            tornadoMode={tornadoMode}
            setTornadoMode={setTornadoMode}
          />
        </ChartCard>

        <div className="note-callout">
          The tornado chart is the most useful view when deciding which input to tweak first — it holds
          everything else steady.
        </div>
      </main>
    </div>
  )
}
