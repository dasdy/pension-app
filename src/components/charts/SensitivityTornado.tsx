import { useTranslation } from 'react-i18next'
import { calc, cloneAppState } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { countryInflationVolatility } from '../../lib/inflation'
import type { InflationVolTornado } from '../../lib/monteCarlo'
import type { AppState, Summary, TornadoMode } from '../../lib/types'
import { balanceTornadoSingleSidedDeltas } from './tornadoLayout'

function ReplacementSalarySensitivity({
  appState,
  baseSum,
}: {
  appState: AppState
  baseSum: Summary
}) {
  const { t } = useTranslation(['common', 'charts'])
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
    return t('charts:tornado.pp', { value: `${sign}${(Math.abs(v) * 100).toFixed(1)}` })
  }

  const label = appState.scaleSalaryWithInflation
    ? t('charts:tornado.rows.salaryFlat')
    : t('charts:tornado.rows.salaryTracks')

  const wHi = (Math.abs(dHi) / maxAbs) * 100
  const wLo = (Math.abs(dLo) / maxAbs) * 100

  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 10 }}>
        {t('charts:tornado.replacementTitle')}
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>
        {t('charts:tornado.baselineReplacement')}{' '}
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
  inflationVol,
}: {
  appState: AppState
  baseSum: Summary
  tornadoMode: TornadoMode
  setTornadoMode: (mode: TornadoMode) => void
  /** MC inputs for the inflation-σ row, computed off-thread by the Visuals worker; null until it lands. */
  inflationVol: InflationVolTornado | null
}) {
  const { t } = useTranslation(['common', 'charts'])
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
      label: t('charts:tornado.rows.retire'),
      hi: sim((s) => {
        s.retireAge = Math.min(s.lifeExp - 1, s.retireAge + 2)
      }),
      lo: sim((s) => {
        s.retireAge = Math.max(s.currentAge + 1, s.retireAge - 2)
      }),
    },
    {
      label: t('charts:tornado.rows.return'),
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
      label: t('charts:tornado.rows.contrib'),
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
      label: t('charts:tornado.rows.start'),
      hi: sim((s) => {
        s.currentAge = Math.max(18, s.currentAge - 5)
      }),
      lo: sim((s) => {
        s.currentAge = Math.min(s.retireAge - 1, s.currentAge + 5)
      }),
    },
    {
      label: t('charts:tornado.rows.inflation'),
      hi: sim((s) => {
        s.inflation = Math.max(0, s.inflation - 0.01)
      }),
      lo: sim((s) => {
        s.inflation += 0.01
      }),
    },
    {
      label: appState.scaleContributionsWithInflation
        ? t('charts:tornado.rows.holdFlat')
        : t('charts:tornado.rows.growWithInflation'),
      hi: sim((s) => {
        s.scaleContributionsWithInflation = !appState.scaleContributionsWithInflation
      }),
      lo: baseValue,
    },
  ].map((row) => {
    const dHiRaw = row.hi - baseValue
    const dLoRaw = row.lo - baseValue
    const { dHi, dLo } = balanceTornadoSingleSidedDeltas(dHiRaw, dLoRaw)
    return { ...row, dHi, dLo }
  })

  // Inflation-volatility row (real mode only): compares the MC 5th-percentile real
  // portfolio at retirement under σ = 0 vs σ = 2× the country default. The two MC runs
  // are computed off the main thread (Visuals worker → `inflationVol`); until they land
  // the row is simply omitted. Other rows' deltas are vs the deterministic baseline, so
  // we render this row's bars on their own MC-p5 scale.
  const countryProfile = getCountry(appState.countryId)
  const defaultInflSigma = countryInflationVolatility(countryProfile).sigma
  const showInflationVolRow =
    appState.realMode && appState.modelInflationVolatility && defaultInflSigma > 0
  let inflationVolRow: (typeof tests)[number] | null = null
  if (showInflationVolRow && inflationVol) {
    // For the pension metric we scale the portfolio-derived income linearly; state pension is fixed.
    const toMetric = (portfolioReal: number) => {
      if (tornadoMode === 'portfolio') return portfolioReal
      const baseP = baseSum.portfolioReal
      if (baseP <= 0) return baseSum.stateReal
      return baseSum.afterTaxReal * (portfolioReal / baseP) + baseSum.stateReal
    }
    const lowP5 = toMetric(inflationVol.lowSigmaP05)
    const highP5 = toMetric(inflationVol.highSigmaP05)
    // Compare σ extremes on the same return paths (isolateInflationSigma); right = σ off, left = ×2σ.
    inflationVolRow = {
      label: t('charts:tornado.rows.inflationSigma'),
      hi: lowP5,
      lo: highP5,
      dHi: lowP5 - highP5,
      dLo: highP5 - lowP5,
    }
  }
  const allTests = inflationVolRow ? [...tests, inflationVolRow] : tests

  // Fixed lever order: impact-based sorting would reshuffle rows when toggling portfolio vs monthly
  // pension because sensitivities rank differently by outcome metric.
  const maxAbs = Math.max(1, ...allTests.flatMap((r) => [Math.abs(r.dHi), Math.abs(r.dLo)]))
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
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>
          {t('charts:tornado.compareAgainst')}
        </span>
        <fieldset className="real-toggle">
          <legend className="sr-only">{t('charts:tornado.metricLegend')}</legend>
          <button
            type="button"
            className={`rt-btn ${tornadoMode === 'portfolio' ? 'on' : ''}`}
            aria-pressed={tornadoMode === 'portfolio'}
            onClick={() => setTornadoMode('portfolio')}
          >
            {t('figures.portfolioAtRetirement')}
          </button>
          <button
            type="button"
            className={`rt-btn ${tornadoMode === 'pension' ? 'on' : ''}`}
            aria-pressed={tornadoMode === 'pension'}
            onClick={() => setTornadoMode('pension')}
          >
            {t('charts:tornado.monthlyPension')}
          </button>
        </fieldset>
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>
        {t('charts:tornado.baselineColon')}{' '}
        <span className="num" style={{ color: 'var(--ink)', fontWeight: 600 }}>
          {tornadoMode === 'pension'
            ? t('charts:shared.perMonth', { amount: fmt.money(baseValue, currency) })
            : fmt.moneyShort(baseValue, currency)}
        </span>
      </div>
      {allTests.map((r) => {
        const wHi = (Math.abs(r.dHi) / maxAbs) * 100
        const wLo = (Math.abs(r.dLo) / maxAbs) * 100
        return (
          <div key={r.label} className="tornado-row">
            <div style={{ textAlign: 'right', fontWeight: 500 }}>{r.label}</div>
            <div className="tornado-half left">
              <div
                className="tornado-bar"
                style={{
                  right: 0,
                  width: `${wLo}%`,
                  background: r.dLo >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                }}
              />
              <span className="num" style={{ position: 'absolute', right: 6, fontSize: 10 }}>
                {fmtDelta(r.dLo)}
              </span>
            </div>
            <div className="tornado-half">
              <div
                className="tornado-bar"
                style={{
                  left: 0,
                  width: `${wHi}%`,
                  background: r.dHi >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                }}
              />
              <span className="num" style={{ position: 'absolute', left: 6, fontSize: 10 }}>
                {fmtDelta(r.dHi)}
              </span>
            </div>
          </div>
        )
      })}
      <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 16, lineHeight: 1.45 }}>
        {t('charts:tornado.footnote')}
        {showInflationVolRow && <> {t('charts:tornado.footnoteInflationSigma')}</>}
      </p>
      <ReplacementSalarySensitivity appState={appState} baseSum={baseSum} />
      <figcaption className="sr-only">
        <table>
          <caption>
            {tornadoMode === 'pension'
              ? t('charts:tornado.captionPension')
              : t('charts:tornado.captionPortfolio')}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t('charts:tornado.input')}</th>
              <th scope="col">{t('charts:tornado.lowSide')}</th>
              <th scope="col">{t('charts:tornado.highSide')}</th>
            </tr>
          </thead>
          <tbody>
            {allTests.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td>{fmtDelta(r.dLo)}</td>
                <td>{fmtDelta(r.dHi)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  )
}
