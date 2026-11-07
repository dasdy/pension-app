import { useTranslation } from 'react-i18next'
import { calc, cloneAppState } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { countryInflationVolatility } from '../../lib/inflation'
import { fmt } from '../../lib/format'
import type { InflationVolTornado } from '../../lib/monteCarlo'
import type { AppState, Summary, TornadoMode } from '../../lib/types'
import { balanceTornadoSingleSidedDeltas } from '../charts/tornadoLayout'
import { basisLabel } from '../charts/chartOptions/_shared'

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
  const { t } = useTranslation(['common', 'charts'])
  if (appState.realMode) return null
  const baselineR = calc.replacementRatio(appState, baseSum)
  const altSt = cloneAppState(appState)
  altSt.scaleSalaryWithInflation = !appState.scaleSalaryWithInflation
  const altSum = calc.summary(altSt)
  const altR = calc.replacementRatio(altSt, altSum)
  const { dHi, dLo } = balanceTornadoSingleSidedDeltas(altR - baselineR, 0)
  const maxAbs = Math.max(0.005, Math.abs(dHi), Math.abs(dLo))

  const fmtPp = (v: number) =>
    t('charts:tornado.pp', { value: `${v >= 0 ? '+' : '−'}${(Math.abs(v) * 100).toFixed(1)}` })
  const label = appState.scaleSalaryWithInflation
    ? t('charts:tornado.mobileRows.salaryFlat')
    : t('charts:tornado.mobileRows.salaryTracks')
  const wHi = (Math.abs(dHi) / maxAbs) * 50
  const wLo = (Math.abs(dLo) / maxAbs) * 50

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 8 }}>
        {t('charts:tornado.replacementTitle')}
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 8 }}>
        {t('charts:tornado.baselineReplacement')}{' '}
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

  const tests: Row[] = [
    {
      label: t('charts:tornado.rows.retire'),
      hiLab: t('charts:tornado.side.plus2y'),
      loLab: t('charts:tornado.side.minus2y'),
      hi: sim((s) => {
        s.retireAge = Math.min(s.lifeExp - 1, s.retireAge + 2)
      }),
      lo: sim((s) => {
        s.retireAge = Math.max(s.currentAge + 1, s.retireAge - 2)
      }),
    },
    {
      label: t('charts:tornado.rows.return'),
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
      label: t('charts:tornado.rows.contrib'),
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
      label: t('charts:tornado.mobileRows.start'),
      hiLab: t('charts:tornado.side.minus5y'),
      loLab: t('charts:tornado.side.plus5y'),
      hi: sim((s) => {
        s.currentAge = Math.max(18, s.currentAge - 5)
      }),
      lo: sim((s) => {
        s.currentAge = Math.min(s.retireAge - 1, s.currentAge + 5)
      }),
    },
    {
      label: t('charts:tornado.rows.inflation'),
      hiLab: t('charts:tornado.side.lower'),
      loLab: t('charts:tornado.side.higher'),
      hi: sim((s) => {
        s.inflation = Math.max(0, s.inflation - 0.01)
      }),
      lo: sim((s) => {
        s.inflation += 0.01
      }),
    },
    {
      label: appState.scaleContributionsWithInflation
        ? t('charts:tornado.mobileRows.holdFlat')
        : t('charts:tornado.mobileRows.growWithInflation'),
      hiLab: t('charts:tornado.side.opposite'),
      loLab: t('charts:tornado.side.baseline'),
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
      label: t('charts:tornado.rows.inflationSigma'),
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

  const maxAbs = Math.max(1, ...allRows.flatMap((r) => [Math.abs(r.dHi), Math.abs(r.dLo)]))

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
      ? t('charts:shared.perMonth', { amount: fmt.money(baseValue, currency) })
      : fmt.moneyShort(baseValue, currency)

  return (
    <figure style={{ margin: 0 }}>
      <fieldset className="real-toggle" style={{ margin: '0 auto 12px', display: 'inline-flex' }}>
        <legend className="sr-only">{t('charts:tornado.metricLegend')}</legend>
        <button
          type="button"
          className={`rt-btn ${tornadoMode === 'portfolio' ? 'on' : ''}`}
          aria-pressed={tornadoMode === 'portfolio'}
          onClick={() => setTornadoMode('portfolio')}
        >
          {t('charts:tornado.portfolio')}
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
          {t('charts:tornado.baseline')}{' '}
          <span className="num" style={{ color: 'var(--ink)', fontWeight: 600 }}>
            {baselineLabel}
          </span>
        </span>
        <span>{basisLabel(t, appState.realMode, currency.symbol)}</span>
      </div>
      {allRows.map((r) => {
        const wHi = (Math.abs(r.dHi) / maxAbs) * 50
        const wLo = (Math.abs(r.dLo) / maxAbs) * 50
        return (
          <div key={r.label} className="m-tornado-row">
            <div className="m-tornado-label">{r.label}</div>
            <div className="m-tornado-bar-track">
              <div className="m-tornado-axis" />
              <div
                className="m-tornado-bar m-tornado-bar-lo"
                style={{
                  width: `${wLo}%`,
                  background: r.dLo >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                }}
              />
              <div
                className="m-tornado-bar m-tornado-bar-hi"
                style={{
                  width: `${wHi}%`,
                  background: r.dHi >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                }}
              />
            </div>
            <div className="m-tornado-deltas">
              <span style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                {r.loLab}{' '}
                <span
                  className="num"
                  style={{
                    color: r.dLo >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                    fontWeight: 600,
                  }}
                >
                  {fmtDelta(r.dLo)}
                </span>
              </span>
              <span style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                {r.hiLab}{' '}
                <span
                  className="num"
                  style={{
                    color: r.dHi >= 0 ? 'var(--sage)' : 'var(--terracotta)',
                    fontWeight: 600,
                  }}
                >
                  {fmtDelta(r.dHi)}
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
        <span>{t('charts:tornado.worse')}</span>
        <span style={{ color: 'var(--ink-2)' }}>{t('charts:tornado.side.baseline')}</span>
        <span>{t('charts:tornado.better')}</span>
      </div>
      <ReplacementSalaryRow appState={appState} baseSum={baseSum} />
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
            {allRows.map((r) => (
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
