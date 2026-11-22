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
import { fmtTornadoDelta, fmtTornadoPp, tornadoBarColor } from './tornadoFormat'
import { TornadoSrTable } from './TornadoSrTable'

/** One desktop row: label column, then a left (downside) and right (upside) half-width box. */
function TornadoBarRow({
  id,
  label,
  dLo,
  dHi,
  scale,
  format,
}: {
  id: string
  label: string
  dLo: number
  dHi: number
  scale: number
  format: (v: number) => string
}) {
  return (
    <div className="tornado-row" data-tornado-row={id}>
      <div style={{ textAlign: 'right', fontWeight: 500 }}>{label}</div>
      <div className="tornado-half left">
        <div
          className="tornado-bar"
          data-side="lo"
          style={{
            right: 0,
            width: `${barFraction(dLo, scale) * 100}%`,
            background: tornadoBarColor(dLo),
          }}
        />
        <span className="num" style={{ position: 'absolute', right: 6, fontSize: 12 }}>
          {format(dLo)}
        </span>
      </div>
      <div className="tornado-half">
        <div
          className="tornado-bar"
          data-side="hi"
          style={{
            left: 0,
            width: `${barFraction(dHi, scale) * 100}%`,
            background: tornadoBarColor(dHi),
          }}
        />
        <span className="num" style={{ position: 'absolute', left: 6, fontSize: 12 }}>
          {format(dHi)}
        </span>
      </div>
    </div>
  )
}

function ReplacementSalarySensitivity({ row }: { row: ReplacementSensitivity }) {
  const { t } = useTranslation(['common', 'charts'])
  const locale = useCountryLocale()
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
        format={(v) => fmtTornadoPp(t, v, locale)}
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
        />
      ))}
      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 16, lineHeight: 1.45 }}>
        {t('charts:tornado.footnote')}
        {model.inflationSigmaApplies && <> {t('charts:tornado.footnoteInflationSigma')}</>}
      </p>
      {replacement && <ReplacementSalarySensitivity row={replacement} />}
      <TornadoSrTable rows={model.rows} mode={tornadoMode} format={fmtDelta} />
    </figure>
  )
}
