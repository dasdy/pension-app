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
import { basisLabel, font } from '../charts/chartOptions/_shared'
import { TornadoSrTable } from '../charts/TornadoSrTable'
import {
  fmtTornadoDelta,
  fmtTornadoPp,
  tornadoSign,
  tornadoTextColor,
} from '../charts/tornadoFormat'

interface Props {
  appState: AppState
  baseSum: Summary
  tornadoMode: TornadoMode
  setTornadoMode: (mode: TornadoMode) => void
  inflationVol: InflationVolTornado | null
}

/**
 * The track is full width and grows both ways from a centre axis at 50%, so a full bar
 * (`barFraction` = 1) is 50% of the track.
 */
function TrackBars({ dLo, dHi, scale }: { dLo: number; dHi: number; scale: number }) {
  return (
    <div className="m-tornado-bar-track">
      <div className="m-tornado-axis" />
      <div
        className="m-tornado-bar m-tornado-bar-lo tornado-fill"
        data-side="lo"
        data-sign={tornadoSign(dLo)}
        style={{ width: `${barFraction(dLo, scale) * 50}%` }}
      />
      <div
        className="m-tornado-bar m-tornado-bar-hi tornado-fill"
        data-side="hi"
        data-sign={tornadoSign(dHi)}
        style={{ width: `${barFraction(dHi, scale) * 50}%` }}
      />
    </div>
  )
}

function ReplacementSalaryRow({ row }: { row: ReplacementSensitivity }) {
  const { t } = useTranslation(['common', 'charts'])
  const locale = useCountryLocale()
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 8 }}>
        {t('charts:tornado.replacementTitle')}
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>
        {t('charts:tornado.baselineReplacement')}{' '}
        <span className="num" style={{ fontWeight: 600, color: 'var(--ink)' }}>
          {fmt.pct(row.baselineRatio, 0, locale)}
        </span>
      </div>
      <div className="m-tornado-row" data-tornado-row="salaryPath">
        <div className="m-tornado-label">{tMsg(t, row.shortLabel)}</div>
        <TrackBars dLo={row.dLo} dHi={row.dHi} scale={row.scale} />
        <div className="m-tornado-deltas">
          <span className="num">{fmtTornadoPp(t, row.dLo, locale)}</span>
          <span className="num">{fmtTornadoPp(t, row.dHi, locale)}</span>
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

  const baselineLabel =
    tornadoMode === 'pension'
      ? t('charts:shared.perMonth', { amount: fmt.money(model.baseValue, currency) })
      : fmt.moneyShort(model.baseValue, currency)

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
          fontSize: 12,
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
      {model.rows.map((r) => (
        <div key={r.id} className="m-tornado-row" data-tornado-row={r.id}>
          <div className="m-tornado-label">{tMsg(t, r.shortLabel)}</div>
          <TrackBars dLo={r.dLo} dHi={r.dHi} scale={model.scale} />
          <div className="m-tornado-deltas">
            {(
              [
                [r.loSide, r.dLo],
                [r.hiSide, r.dHi],
              ] as const
            ).map(([side, d], i) => (
              <span key={i} style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                {tMsg(t, side)}{' '}
                <span className="num" style={{ color: tornadoTextColor(d), fontWeight: 600 }}>
                  {fmtDelta(d)}
                </span>
              </span>
            ))}
          </div>
        </div>
      ))}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: font,
          fontSize: 12,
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
      {replacement && <ReplacementSalaryRow row={replacement} />}
      <TornadoSrTable rows={model.rows} mode={tornadoMode} format={fmtDelta} />
    </figure>
  )
}
