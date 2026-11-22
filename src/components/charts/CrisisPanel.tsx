import { useId } from 'react'
import { GlossaryHtml } from '../GlossaryHtml'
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
  const { t } = useTranslation(['common', 'charts'])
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
    crisisNote = t('charts:crisisPanel.windowNote', {
      from: state.currentAge + y0,
      to: state.currentAge + y0 + preset.shocks.length - 1,
    })
  }
  const pct1 = (v: number) => fmt.decimal(v * 100, 1, currency.locale)
  const inflationPct = fmt.decimal(state.inflation * 100, 2, currency.locale)

  return (
    <div className="crisis-panel">
      <div className="crisis-head">
        <div>
          <h3 className="crisis-title">{t('charts:crisisPanel.title')}</h3>
          <p className="crisis-sub">{t('charts:crisisPanel.subtitle')}</p>
        </div>
        <button
          type="button"
          className={`crisis-toggle ${crisis.enabled ? 'on' : ''}`}
          onClick={() => state.setMcCrisis({ enabled: !crisis.enabled })}
        >
          <span>{crisis.enabled ? t('charts:crisisPanel.on') : t('charts:crisisPanel.off')}</span>
          <span className="crisis-switch" />
        </button>
      </div>
      <div className={`crisis-controls ${crisis.enabled ? '' : 'hidden'}`}>
        <div className="crisis-field">
          <label htmlFor={scenarioId}>{t('charts:crisisPanel.scenario')}</label>
          <select
            id={scenarioId}
            className="crisis-select"
            value={crisis.type}
            onChange={(e) => state.setMcCrisis({ type: e.target.value as CrisisType })}
          >
            {Object.entries(CRISIS_PRESETS).map(([key, v]) => (
              <option key={key} value={key}>
                {t('charts:crisisPanel.option', {
                  label: tMsg(t, v.labelKey),
                  summary: tMsg(t, v.summaryKey),
                })}
              </option>
            ))}
          </select>
        </div>
        <div className="crisis-field">
          <label htmlFor={crisisAgeId}>{t('charts:crisisPanel.hitsAt')}</label>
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
            <span className="crisis-age-val num">
              {t('charts:crisisPanel.ageValue', { age: crisis.age })}
            </span>
          </div>
        </div>
      </div>
      {crisis.enabled && (
        <div className="crisis-note">
          <GlossaryHtml
            html={t('charts:crisisPanel.showingHtml', {
              label: tMsg(t, preset.labelKey),
              summary: tMsg(t, preset.summaryKey),
            })}
          />
        </div>
      )}
      <div className="mc-meta" style={{ marginTop: 12 }}>
        <div className="mc-meta-col">
          <h3>{t('charts:crisisPanel.variedTitle')}</h3>
          <ul>
            <li>
              <GlossaryHtml
                html={t('charts:crisisPanel.factorsHtml', {
                  equity: Math.round(mc.portfolioMix.equity * 100),
                  bonds: Math.round(mc.portfolioMix.bonds * 100),
                  cash: Math.round(mc.portfolioMix.cash * 100),
                  ret: pct1(mc.avgReturn),
                  sd: pct1(mc.sd),
                })}
              />{' '}
              <InfoBtn info={INFO.eli5Factors} />
            </li>
            <li>
              {state.modelInflationVolatility && mc.inflationSigma > 0 ? (
                <>
                  <GlossaryHtml
                    html={t('charts:crisisPanel.inflationOnHtml', {
                      mean: inflationPct,
                      sigma: pct1(mc.inflationSigma),
                      rho: fmt.decimal(mc.inflationPersistence, 2, currency.locale),
                    })}
                  />{' '}
                  <InfoBtn info={INFO.eli5InflationOn} />
                </>
              ) : (
                <>
                  <GlossaryHtml
                    html={t('charts:crisisPanel.inflationOffHtml', { mean: inflationPct })}
                  />{' '}
                  <InfoBtn info={INFO.eli5InflationOff} />
                </>
              )}
            </li>
            <li>
              <GlossaryHtml html={t('charts:crisisPanel.drawdownHtml')} />{' '}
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
          <h3>{t('charts:crisisPanel.fixedTitle')}</h3>
          <ul>
            <li>
              <GlossaryHtml
                html={
                  state.scaleContributionsWithInflation
                    ? t('charts:crisisPanel.contribScaledHtml', {
                        first: fmt.moneyShort(mc.annualContrib, currency),
                        last: fmt.moneyShort(mc.annualContribLastYear, currency),
                      })
                    : t('charts:crisisPanel.contribFlatHtml', {
                        annual: fmt.moneyShort(mc.annualContrib, currency),
                        monthly: fmt.moneyShort(mc.annualContrib / 12, currency),
                      })
                }
              />
            </li>
            <li>
              <GlossaryHtml
                html={t('charts:crisisPanel.horizonHtml', {
                  years: mc.years,
                  toRetire: mc.yearsToRetire,
                  drawdown: mc.years - mc.yearsToRetire,
                  count: mc.N,
                })}
              />
            </li>
            <li>
              <GlossaryHtml html={t('charts:crisisPanel.productsHtml')} />
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
