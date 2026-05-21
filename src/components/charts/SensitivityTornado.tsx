import { calc, cloneAppState } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { countryInflationVolatility } from '../../lib/inflation'
import { runMonteCarlo } from '../../lib/monteCarlo'
import type { AppState, Summary, TornadoMode } from '../../lib/types'
import { balanceTornadoSingleSidedDeltas } from './tornadoLayout'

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

export function SensitivityTornado({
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
      lo: baseValue,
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
  const defaultInflSigma = countryInflationVolatility(countryProfile).sigma
  const showInflationVolRow =
    appState.realMode && appState.modelInflationVolatility && defaultInflSigma > 0
  let inflationVolRow: (typeof tests)[number] | null = null
  if (showInflationVolRow) {
    const mcOpts = { isolateInflationSigma: true } as const
    const mcDefault = runMonteCarlo(appState, mcOpts)
    const mcLowSigma = runMonteCarlo(appState, { inflationSigma: 0, ...mcOpts })
    const mcHighSigma = runMonteCarlo(appState, {
      inflationSigma: defaultInflSigma * 2,
      ...mcOpts,
    })
    const retireIdx = mcDefault.yearsToRetire
    // For the pension metric we scale the portfolio-derived income linearly; state pension is fixed.
    const toMetric = (portfolioReal: number) => {
      if (tornadoMode === 'portfolio') return portfolioReal
      const baseP = baseSum.portfolioReal
      if (baseP <= 0) return baseSum.stateReal
      return baseSum.afterTaxReal * (portfolioReal / baseP) + baseSum.stateReal
    }
    const lowP5 = toMetric(mcLowSigma.bands[retireIdx].p05)
    const highP5 = toMetric(mcHighSigma.bands[retireIdx].p05)
    // Compare σ extremes on the same return paths (isolateInflationSigma); right = σ off, left = ×2σ.
    inflationVolRow = {
      label: `Inflation σ (off / ×2) — downside p5`,
      hi: lowP5,
      hiLab: 'σ = 0',
      lo: highP5,
      loLab: `σ = ${(defaultInflSigma * 200).toFixed(1)}%`,
      dHi: lowP5 - highP5,
      dLo: highP5 - lowP5,
    }
  }
  const allTests = inflationVolRow ? [...tests, inflationVolRow] : tests

  // Fixed lever order: impact-based sorting would reshuffle rows when toggling portfolio vs monthly
  // pension because sensitivities rank differently by outcome metric.
  const maxAbs = Math.max(1, ...allTests.flatMap((t) => [Math.abs(t.dHi), Math.abs(t.dLo)]))
  const fmtDelta = (v: number) => {
    const sign = v >= 0 ? '+' : '−'
    return (
      sign +
      (tornadoMode === 'pension'
        ? fmt.money(Math.abs(v), currency)
        : fmt.moneyShort(Math.abs(v), currency))
    )
  }

  return (
    <figure>
      <div className="tornado-header">
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>Compare against:</span>
        <div className="real-toggle" role="group" aria-label="Tornado comparison metric">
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
          {tornadoMode === 'pension'
            ? fmt.money(baseValue, currency) + '/mo'
            : fmt.moneyShort(baseValue, currency)}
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
        The inflation-linked contribution row compares your current setting to the opposite
        assumption (portfolio / monthly pension deltas). Salary path contrasts are in nominal mode
        below — those change the replacement-rate benchmark, not the simulated pot.
        {showInflationVolRow && (
          <>
            {' '}
            The last row uses the Monte Carlo 5th-percentile real portfolio at retirement
            (everything above is deterministic): right = σ off, left = doubled σ, on the same
            simulated return paths.
          </>
        )}
      </p>
      <ReplacementSalarySensitivity appState={appState} baseSum={baseSum} />
      <figcaption className="sr-only">
        <table>
          <caption>
            Sensitivity tornado: impact of changing one input at a time on{' '}
            {tornadoMode === 'pension' ? 'monthly pension' : 'portfolio at retirement'}
          </caption>
          <thead>
            <tr>
              <th scope="col">Input</th>
              <th scope="col">Low-side change</th>
              <th scope="col">High-side change</th>
            </tr>
          </thead>
          <tbody>
            {allTests.map((t) => (
              <tr key={t.label}>
                <th scope="row">{t.label}</th>
                <td>{fmtDelta(t.dLo)}</td>
                <td>{fmtDelta(t.dHi)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  )
}
