import { useId } from 'react'
import { GlossaryLink } from '../GlossaryLink'
import { InfoBtn } from '../inputs/InfoBtn'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { INFO } from '../../lib/info'
import { CRISIS_PRESETS, runMonteCarlo } from '../../lib/monteCarlo'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../store/useAppStore'
import type { CrisisType } from '../../lib/types'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'

export function CrisisPanel({ mc }: { mc: ReturnType<typeof runMonteCarlo> }) {
  const { t } = useTranslation()
  const scenarioId = useId()
  const crisisAgeId = useId()
  const state = useAppStore(
    useShallow((s) => ({ ...selectCountrySlice(s), setMcCrisis: s.setMcCrisis })),
  )
  const currency = getCountry(state.countryId).currency
  const crisis = state.mcCrisis
  const preset = CRISIS_PRESETS[crisis.type]
  const minAge = state.currentAge + 1
  // Crisis can now span into early drawdown — sequence-of-returns shocks just after retirement
  // are the canonical pension-killing scenario.
  const maxAge = state.lifeExp - preset.shocks.length
  let crisisNote: string | null = null
  if (crisis.enabled) {
    const y0 = mc.crisisStartY
    const a0 = state.currentAge + y0
    const a1 = state.currentAge + y0 + preset.shocks.length - 1
    crisisNote = `Equity-factor return at ages ${a0}–${a1} is forced to the preset shock; bonds and cash still draw normally.`
  }

  return (
    <div className="crisis-panel">
      <div className="crisis-head">
        <div>
          <h3 className="crisis-title">What if a crisis hits?</h3>
          <p className="crisis-sub">
            Force a specific market shock — most damaging in the years just after retirement
          </p>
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
          <label htmlFor={scenarioId}>Scenario</label>
          <select
            id={scenarioId}
            className="crisis-select"
            value={crisis.type}
            onChange={(e) => state.setMcCrisis({ type: e.target.value as CrisisType })}
          >
            {Object.entries(CRISIS_PRESETS).map(([key, v]) => (
              <option key={key} value={key}>
                {tMsg(t, v.labelKey)} — {tMsg(t, v.summaryKey)}
              </option>
            ))}
          </select>
        </div>
        <div className="crisis-field">
          <label htmlFor={crisisAgeId}>Hits at age</label>
          <div className="crisis-age-row">
            <input
              id={crisisAgeId}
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
          Showing <strong>{tMsg(t, preset.labelKey)}</strong>: {tMsg(t, preset.summaryKey)}
        </div>
      )}
      <div className="mc-meta" style={{ marginTop: 12 }}>
        <div className="mc-meta-col">
          <h3>Varied across paths</h3>
          <ul>
            <li>
              Three correlated factors (equity / bonds / cash) drive returns. Your portfolio mix is{' '}
              <span className="num">{Math.round(mc.portfolioMix.equity * 100)}%</span> equity ·{' '}
              <span className="num">{Math.round(mc.portfolioMix.bonds * 100)}%</span> bonds ·{' '}
              <span className="num">{Math.round(mc.portfolioMix.cash * 100)}%</span> cash, giving an
              expected return of <span className="num">{(mc.avgReturn * 100).toFixed(1)}%</span>{' '}
              with portfolio <GlossaryLink term="sigma">σ</GlossaryLink>{' '}
              <span className="num">{(mc.sd * 100).toFixed(1)}%</span> implied by the factor mix.{' '}
              <InfoBtn info={INFO.eli5Factors} />
            </li>
            <li>
              {state.modelInflationVolatility && mc.inflationSigma > 0 ? (
                <>
                  Inflation follows an <GlossaryLink term="ar1">AR(1)</GlossaryLink> process around
                  your <span className="num">{(state.inflation * 100).toFixed(2)}%</span> mean (
                  <GlossaryLink term="sigma">σ</GlossaryLink> ={' '}
                  <span className="num">{(mc.inflationSigma * 100).toFixed(1)}%</span>, persistence{' '}
                  <GlossaryLink term="rho">ρ</GlossaryLink> ={' '}
                  <span className="num">{mc.inflationPersistence.toFixed(2)}</span>) — so each path
                  has its own price level. In “Real” mode bands are deflated by each path's own
                  cumulative inflation, not a single deterministic deflator. Deterministic charts
                  use a conservative rate (mean + 0.5σ) when volatility is enabled in Assumptions.{' '}
                  <InfoBtn info={INFO.eli5InflationOn} />
                </>
              ) : (
                <>
                  Inflation is fixed at your{' '}
                  <span className="num">{(state.inflation * 100).toFixed(2)}%</span> assumption on
                  every path (volatility off in Assumptions). In “Real” mode bands use that same
                  cumulative deflator on all paths. <InfoBtn info={INFO.eli5InflationOff} />
                </>
              )}
            </li>
            <li>
              In drawdown each path takes a <strong>real-constant</strong> monthly draw set at
              retirement from that path's own portfolio. Returns stay stochastic — so a bad year
              right after retirement is what drives plan failure.{' '}
              <InfoBtn info={INFO.eli5Drawdown} />
            </li>
            {crisisNote && (
              <li>
                {crisisNote} <InfoBtn info={INFO.eli5Crisis} />
              </li>
            )}
          </ul>
        </div>
        <div className="mc-meta-col">
          <h3>Held fixed</h3>
          <ul>
            <li>
              Total yearly contribution
              {state.scaleContributionsWithInflation ? (
                <>
                  : steps up each year with that path's inflation (deterministic projection uses the
                  mean). Year 1{' '}
                  <span className="num">{fmt.moneyShort(mc.annualContrib, currency)}</span>/yr;
                  mean-path final accumulation year{' '}
                  <span className="num">{fmt.moneyShort(mc.annualContribLastYear, currency)}</span>
                  /yr.
                </>
              ) : (
                <>
                  {' '}
                  held at <span className="num">{fmt.moneyShort(mc.annualContrib, currency)}</span>
                  /yr ({fmt.moneyShort(mc.annualContrib / 12, currency)}/mo equivalent).
                </>
              )}
            </li>
            <li>
              Horizon: <span className="num">{mc.years}</span> years total (
              <span className="num">{mc.yearsToRetire}</span> to retirement +{' '}
              <span className="num">{mc.years - mc.yearsToRetire}</span> drawdown);{' '}
              <span className="num">{mc.N}</span> paths
            </li>
            <li>
              While accumulating, each product evolves with its own factor-driven returns (so
              diversification shows in the spread). After retirement the whole pot grows at your{' '}
              <em>return during retirement</em> assumption and the draw is taken using your chosen
              withdrawal sequencing.
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
