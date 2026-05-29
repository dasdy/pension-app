import { calc, cloneAppState } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { countryInflationVolatility } from '../../lib/inflation'
import { fmt } from '../../lib/format'
import type { InflationVolTornado } from '../../lib/monteCarlo'
import type { AppState, Summary, TornadoMode } from '../../lib/types'
import { balanceTornadoSingleSidedDeltas } from '../charts/tornadoLayout'

interface Props {
  appState: AppState
  baseSum: Summary
  tornadoMode: TornadoMode
  setTornadoMode: (mode: TornadoMode) => void
  inflationVol: InflationVolTornado | null
}

interface Row {
  label: string
  dHi: number
  dLo: number
  hiLab: string
  loLab: string
}

function ReplacementSalaryRow({ appState, baseSum }: { appState: AppState; baseSum: Summary }) {
  if (appState.realMode) return null
  const baselineR = calc.replacementRatio(appState, baseSum)
  const altSt = cloneAppState(appState)
  altSt.scaleSalaryWithInflation = !appState.scaleSalaryWithInflation
  const altSum = calc.summary(altSt)
  const altR = calc.replacementRatio(altSt, altSum)
  const { dHi, dLo } = balanceTornadoSingleSidedDeltas(altR - baselineR, 0)
  const maxAbs = Math.max(0.005, Math.abs(dHi), Math.abs(dLo))

  const fmtPp = (v: number) => `${v >= 0 ? '+' : '−'}${(Math.abs(v) * 100).toFixed(1)} pp`
  const label = appState.scaleSalaryWithInflation
    ? 'Flat nominal salary (vs inflation-tracked)'
    : 'Salary tracks inflation (vs flat nominal)'
  const wHi = (Math.abs(dHi) / maxAbs) * 50
  const wLo = (Math.abs(dLo) / maxAbs) * 50

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 8 }}>
        Replacement-rate sensitivity · nominal mode
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 8 }}>
        Baseline replacement:{' '}
        <span className="num" style={{ fontWeight: 600, color: 'var(--ink)' }}>
          {(baselineR * 100).toFixed(0)}%
        </span>
      </div>
      <div className="m-tornado-row">
        <div className="m-tornado-label">{label}</div>
        <div className="m-tornado-bar-track">
          <div className="m-tornado-axis" />
          <div
            className="m-tornado-bar m-tornado-bar-lo"
            style={{
              width: `${wLo}%`,
              background: dLo >= 0 ? 'var(--sage)' : 'var(--terracotta)',
            }}
          />
          <div
            className="m-tornado-bar m-tornado-bar-hi"
            style={{
              width: `${wHi}%`,
              background: dHi >= 0 ? 'var(--sage)' : 'var(--terracotta)',
            }}
          />
        </div>
        <div className="m-tornado-deltas">
          <span className="num">{fmtPp(dLo)}</span>
          <span className="num">{fmtPp(dHi)}</span>
        </div>
      </div>
    </div>
  )
}

export function MobileTornado({
  appState,
  baseSum,
  tornadoMode,
  setTornadoMode,
  inflationVol,
}: Props) {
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

  const tests: Row[] = [
    {
      label: 'Retire later / earlier',
      hiLab: '+2 yrs',
      loLab: '−2 yrs',
      hi: sim((s) => {
        s.retireAge = Math.min(s.lifeExp - 1, s.retireAge + 2)
      }),
      lo: sim((s) => {
        s.retireAge = Math.max(s.currentAge + 1, s.retireAge - 2)
      }),
    },
    {
      label: 'Investment return ±1%/yr',
      hiLab: '+1%',
      loLab: '−1%',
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
    },
    {
      label: 'Monthly contributions ±25%',
      hiLab: '+25%',
      loLab: '−25%',
      hi: sim((s) => {
        for (const k of Object.keys(s.products)) {
          s.products[k].monthly *= 1.25
        }
      }),
      lo: sim((s) => {
        for (const k of Object.keys(s.products)) {
          s.products[k].monthly *= 0.75
        }
      }),
    },
    {
      label: 'Start 5 yrs earlier / later',
      hiLab: '−5 yrs',
      loLab: '+5 yrs',
      hi: sim((s) => {
        s.currentAge = Math.max(18, s.currentAge - 5)
      }),
      lo: sim((s) => {
        s.currentAge = Math.min(s.retireAge - 1, s.currentAge + 5)
      }),
    },
    {
      label: 'Inflation ±1%',
      hiLab: 'lower',
      loLab: 'higher',
      hi: sim((s) => {
        s.inflation = Math.max(0, s.inflation - 0.01)
      }),
      lo: sim((s) => {
        s.inflation += 0.01
      }),
    },
    {
      label: appState.scaleContributionsWithInflation
        ? 'Hold contributions flat'
        : 'Grow contributions with inflation',
      hiLab: 'opposite',
      loLab: 'baseline',
      hi: sim((s) => {
        s.scaleContributionsWithInflation = !appState.scaleContributionsWithInflation
      }),
      lo: baseValue,
    },
  ].map(({ label, hi, lo, hiLab, loLab }) => {
    const { dHi, dLo } = balanceTornadoSingleSidedDeltas(hi - baseValue, lo - baseValue)
    return { label, hiLab, loLab, dHi, dLo }
  })

  // Inflation-σ row (real mode + MC available): isolate inflation volatility.
  const countryProfile = getCountry(appState.countryId)
  const defaultInflSigma = countryInflationVolatility(countryProfile).sigma
  const showInflationVolRow =
    appState.realMode && appState.modelInflationVolatility && defaultInflSigma > 0
  let inflationVolRow: Row | null = null
  if (showInflationVolRow && inflationVol) {
    const toMetric = (portfolioReal: number) => {
      if (tornadoMode === 'portfolio') return portfolioReal
      const baseP = baseSum.portfolioReal
      if (baseP <= 0) return baseSum.stateReal
      return baseSum.afterTaxReal * (portfolioReal / baseP) + baseSum.stateReal
    }
    const lowP5 = toMetric(inflationVol.lowSigmaP05)
    const highP5 = toMetric(inflationVol.highSigmaP05)
    inflationVolRow = {
      label: 'Inflation σ (off / ×2) — downside p5',
      hiLab: 'σ = 0',
      loLab: `σ = ${(defaultInflSigma * 200).toFixed(1)}%`,
      dHi: lowP5 - highP5,
      dLo: highP5 - lowP5,
    }
  }
  // Fixed lever order — matches desktop. Sorting by impact would reshuffle rows when the
  // user toggles Portfolio ↔ Monthly pension (sensitivities rank differently per metric),
  // which makes the chart unreadable mid-interaction.
  const allRows: Row[] = inflationVolRow ? [...tests, inflationVolRow] : tests

  const maxAbs = Math.max(1, ...allRows.flatMap((t) => [Math.abs(t.dHi), Math.abs(t.dLo)]))

  const fmtDelta = (v: number) => {
    const sign = v >= 0 ? '+' : '−'
    return (
      sign +
      (tornadoMode === 'pension'
        ? fmt.money(Math.abs(v), currency)
        : fmt.moneyShort(Math.abs(v), currency))
    )
  }

  const baselineLabel =
    tornadoMode === 'pension'
      ? fmt.money(baseValue, currency) + '/mo'
      : fmt.moneyShort(baseValue, currency)

  return (
    <figure style={{ margin: 0 }}>
      <div
        className="real-toggle"
        role="group"
        aria-label="Tornado comparison metric"
        style={{ margin: '0 auto 12px', display: 'inline-flex' }}
      >
        <button
          type="button"
          className={`rt-btn ${tornadoMode === 'portfolio' ? 'on' : ''}`}
          aria-pressed={tornadoMode === 'portfolio'}
          onClick={() => setTornadoMode('portfolio')}
        >
          Portfolio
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
      <div
        style={{
          fontSize: 11.5,
          color: 'var(--muted)',
          marginBottom: 10,
          display: 'flex',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <span style={{ whiteSpace: 'nowrap' }}>
          Baseline{' '}
          <span className="num" style={{ color: 'var(--ink)', fontWeight: 600 }}>
            {baselineLabel}
          </span>
        </span>
        <span>
          {appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`}
        </span>
      </div>
      {allRows.map((t) => {
        const wHi = (Math.abs(t.dHi) / maxAbs) * 50
        const wLo = (Math.abs(t.dLo) / maxAbs) * 50
        return (
          <div key={t.label} className="m-tornado-row">
            <div className="m-tornado-label">{t.label}</div>
            <div className="m-tornado-bar-track">
              <div className="m-tornado-axis" />
              <div
                className="m-tornado-bar m-tornado-bar-lo"
                style={{
                  width: `${wLo}%`,
                  background: t.dLo >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                }}
              />
              <div
                className="m-tornado-bar m-tornado-bar-hi"
                style={{
                  width: `${wHi}%`,
                  background: t.dHi >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                }}
              />
            </div>
            <div className="m-tornado-deltas">
              <span style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                {t.loLab}{' '}
                <span
                  className="num"
                  style={{
                    color: t.dLo >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                    fontWeight: 600,
                  }}
                >
                  {fmtDelta(t.dLo)}
                </span>
              </span>
              <span style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                {t.hiLab}{' '}
                <span
                  className="num"
                  style={{
                    color: t.dHi >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                    fontWeight: 600,
                  }}
                >
                  {fmtDelta(t.dHi)}
                </span>
              </span>
            </div>
          </div>
        )
      })}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: 9.5,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--muted)',
          marginTop: 9,
        }}
      >
        <span>← worse</span>
        <span style={{ color: 'var(--ink-2)' }}>baseline</span>
        <span>better →</span>
      </div>
      <ReplacementSalaryRow appState={appState} baseSum={baseSum} />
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
            {allRows.map((t) => (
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
