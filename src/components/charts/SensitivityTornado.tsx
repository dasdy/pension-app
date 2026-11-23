import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { useCountryLocale } from '../../hooks/useCountryLocale'
import type { InflationVolTornado } from '../../lib/monteCarlo'
import {
  barFraction,
  replacementSensitivity,
  tornadoModel,
  tornadoScenarios,
  type ReplacementSensitivity,
} from '../../lib/tornado'
import type { AppState, Summary, TornadoMode } from '../../lib/types'
import { fmtTornadoDelta, fmtTornadoPp, tornadoGutterCh, tornadoSign } from './tornadoFormat'
import { TornadoSrTable } from './TornadoSrTable'

/**
 * One side of a desktop row. The bar grows from the zero axis; its value label sits just past
 * the bar end, away from zero, in a gutter the track leaves free on the half's outer edge.
 */
function TornadoHalf({
  side,
  delta,
  scale,
  format,
}: {
  side: 'lo' | 'hi'
  delta: number
  scale: number
  format: (v: number) => string
}) {
  const reach = `${barFraction(delta, scale) * 100}%`
  return (
    <div className={`tornado-half ${side}`}>
      <div className="tornado-track">
        <div
          className="tornado-bar tornado-fill"
          data-side={side}
          data-sign={tornadoSign(delta)}
          style={{ width: reach }}
        />
        <span
          className="num tornado-value"
          data-tornado-value={side}
          style={
            side === 'lo' ? { right: `calc(${reach} + 6px)` } : { left: `calc(${reach} + 6px)` }
          }
        >
          {format(delta)}
        </span>
      </div>
    </div>
  )
}

/** One desktop row: label column, then a left (downside) and right (upside) half-width box. */
function TornadoBarRow({
  id,
  label,
  dLo,
  dHi,
  scale,
  format,
  gutterCh,
}: {
  id: string
  label: string
  dLo: number
  dHi: number
  scale: number
  format: (v: number) => string
  /** Value-label gutter, from `tornadoGutterCh` over every value the chart shows. */
  gutterCh: number
}) {
  return (
    <div
      className="tornado-row"
      data-tornado-row={id}
      style={{ ['--tornado-gutter' as string]: `${gutterCh}ch` }}
    >
      <div className="tornado-label">{label}</div>
      <TornadoHalf side="lo" delta={dLo} scale={scale} format={format} />
      <TornadoHalf side="hi" delta={dHi} scale={scale} format={format} />
    </div>
  )
}

function ReplacementSalarySensitivity({ row }: { row: ReplacementSensitivity }) {
  const { t } = useTranslation(['common', 'charts'])
  const locale = useCountryLocale()
  const format = (v: number) => fmtTornadoPp(t, v, locale)
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 10 }}>
        {t('charts:tornado.replacementTitle')}
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>
        {t('charts:tornado.baselineReplacement')}{' '}
        <span className="num" style={{ fontWeight: 600, color: 'var(--ink)' }}>
          {fmt.pct(row.baselineRatio, 0, locale)}
        </span>
      </div>
      <TornadoBarRow
        id="salaryPath"
        label={tMsg(t, row.label)}
        dLo={row.dLo}
        dHi={row.dHi}
        scale={row.scale}
        format={format}
        gutterCh={tornadoGutterCh([row.dLo, row.dHi], format)}
      />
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
  const scenarios = useMemo(() => tornadoScenarios(appState), [appState])
  const model = useMemo(
    () => tornadoModel(appState, baseSum, tornadoMode, scenarios, inflationVol),
    [appState, baseSum, tornadoMode, scenarios, inflationVol],
  )
  const replacement = useMemo(
    () => replacementSensitivity(appState, baseSum, scenarios),
    [appState, baseSum, scenarios],
  )
  const fmtDelta = (v: number) => fmtTornadoDelta(v, tornadoMode, currency)
  const gutterCh = tornadoGutterCh(
    model.rows.flatMap((r) => [r.dLo, r.dHi]),
    fmtDelta,
  )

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
            ? t('charts:shared.perMonth', { amount: fmt.money(model.baseValue, currency) })
            : fmt.moneyShort(model.baseValue, currency)}
        </span>
      </div>
      {model.rows.map((r) => (
        <TornadoBarRow
          key={r.id}
          id={r.id}
          label={tMsg(t, r.label)}
          dLo={r.dLo}
          dHi={r.dHi}
          scale={model.scale}
          format={fmtDelta}
          gutterCh={gutterCh}
        />
      ))}
      <div className="tornado-axis-caption" aria-hidden="true">
        <span>{t('charts:tornado.worse')}</span>
        <span className="tornado-axis-baseline">{t('charts:tornado.side.baseline')}</span>
        <span>{t('charts:tornado.better')}</span>
      </div>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 16, lineHeight: 1.45 }}>
        {t('charts:tornado.footnote')}
        {model.inflationSigmaApplies && <> {t('charts:tornado.footnoteInflationSigma')}</>}
      </p>
      {replacement && <ReplacementSalarySensitivity row={replacement} />}
      <TornadoSrTable rows={model.rows} mode={tornadoMode} format={fmtDelta} />
    </figure>
  )
}
