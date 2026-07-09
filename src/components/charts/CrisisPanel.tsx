import { useId } from 'react'
import { GlossaryLink } from '../GlossaryLink'
import { InfoBtn } from '../inputs/InfoBtn'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { InfoContent } from '../../lib/info'
import { CRISIS_PRESETS, runMonteCarlo } from '../../lib/monteCarlo'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../store/useAppStore'
import type { CrisisType } from '../../lib/types'

const ELI5_FACTORS: InfoContent = {
  title: 'How returns are simulated — ELI5',
  body:
    '<p>Imagine <strong>three dice</strong>, one for stocks, one for bonds, one for cash. Each simulated year we roll all three. They are a little linked — when stocks have a bad year, bonds and cash sometimes wobble too.</p>' +
    '<p>Your money is split across those three buckets, so the dice you hold more of matters more for your year.</p>' +
    '<p>Over decades the lucky and unlucky paths average out to the <strong>expected return</strong>. But in any single year you can be far above or below it — <strong>σ</strong> is just the typical size of that wobble.</p>',
}

const ELI5_INFL_ON: InfoContent = {
  title: 'How inflation is simulated — ELI5',
  body:
    "<p>Prices don't go up by the same amount every year. We let inflation <strong>wobble</strong> around your guess.</p>" +
    "<p>It also has a <strong>memory</strong>: if last year was high, this year is more likely to be high too. That's what <strong>persistence (ρ)</strong> means — ρ near 1 = shocks linger, ρ near 0 = every year is fresh.</p>" +
    '<p>So every simulated future lives in its own tiny economy with its own price story. When you flip to <strong>Real</strong> mode, each path is shrunk by the prices <em>that path</em> actually saw — not by one shared curve.</p>',
}

const ELI5_INFL_OFF: InfoContent = {
  title: 'How inflation is simulated — ELI5',
  body:
    "<p>You've switched the inflation wobble off in Assumptions, so we use the same inflation number every year on every path.</p>" +
    '<p>In <strong>Real</strong> mode every path is shrunk by the same fixed amount per year to show what the money will actually buy.</p>',
}

const ELI5_DRAWDOWN: InfoContent = {
  title: 'How drawdown works — ELI5',
  body:
    '<p>When a path reaches retirement age, it looks at how much it managed to save and picks a <strong>monthly allowance it can afford</strong>.</p>' +
    "<p>From then on it sticks to that same <strong>buying power</strong> — the cash amount nudges up with that path's inflation so what you can actually buy stays steady (that's the &ldquo;real-constant&rdquo; bit).</p>" +
    "<p>Markets keep wobbling through retirement. If there's a crash right after you stop working you eat into a smaller pot and the plan can break — that's why <strong>bad-luck-early</strong> hurts way more than bad-luck-late (financial advisors call this <em>sequence-of-returns risk</em>).</p>",
}

const ELI5_CRISIS: InfoContent = {
  title: 'What the crisis switch does — ELI5',
  body:
    '<p>The crisis switch lets you ask: <em>what if a specific bad market happens at age X?</em></p>' +
    '<p>For the years you choose, every path has its <strong>stocks dice replaced by the preset crash</strong> — same crash on every path. Bonds and cash still roll normally.</p>' +
    '<p>Useful for stress-testing: e.g. &ldquo;what if 2008 hits me right after I retire?&rdquo;.</p>',
}

export function CrisisPanel({ mc }: { mc: ReturnType<typeof runMonteCarlo> }) {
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
                {v.label} — {v.summary}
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
          Showing <strong>{preset.label}</strong>: {preset.summary}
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
              <InfoBtn info={ELI5_FACTORS} />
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
                  <InfoBtn info={ELI5_INFL_ON} />
                </>
              ) : (
                <>
                  Inflation is fixed at your{' '}
                  <span className="num">{(state.inflation * 100).toFixed(2)}%</span> assumption on
                  every path (volatility off in Assumptions). In “Real” mode bands use that same
                  cumulative deflator on all paths. <InfoBtn info={ELI5_INFL_OFF} />
                </>
              )}
            </li>
            <li>
              In drawdown each path takes a <strong>real-constant</strong> monthly draw set at
              retirement from that path's own portfolio. Returns stay stochastic — so a bad year
              right after retirement is what drives plan failure. <InfoBtn info={ELI5_DRAWDOWN} />
            </li>
            {crisisNote && (
              <li>
                {crisisNote} <InfoBtn info={ELI5_CRISIS} />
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
