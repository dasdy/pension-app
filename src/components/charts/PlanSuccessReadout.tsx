import { useTranslation } from 'react-i18next'
import type { WithdrawalMode } from '../../lib/types'
import { binomialSePp } from '../../lib/stats'
import { successPillClass } from '../../lib/chartVerdicts'
import { fmt } from '../../lib/format'
import { useCountryLocale } from '../../hooks/useCountryLocale'

interface Props {
  successRate: number
  medianDepletionAge: number | null
  lifeExp: number
  /** Number of Monte Carlo paths behind the success share (the full display run). */
  paths: number
  /** Highest fixed withdrawal rate (decimal) that clears `confidence`, or null if none does. */
  maxSafeRate: number | null
  /** Confidence threshold behind `maxSafeRate` (e.g. 0.9). */
  confidence: number
  /** Paths behind the SWR search (its own cheaper count) — frames the rate's sampling noise. */
  swrPaths: number
  /**
   * The user's currently selected drawdown sizing. The SWR search always runs in
   * fixed-rate mode, so when the user is in `amortized` we frame it as a
   * comparison number rather than "for your plan".
   */
  withdrawalMode: WithdrawalMode
}

/**
 * MC sampling noise on the SWR at N=200 paths is roughly ±0.5pp (binomial SE on
 * success rate ≈ 2pp at p=0.9, divided by the local slope of success-vs-rate).
 * Round the display to that resolution so we don't imply 0.1pp precision the
 * search can't actually deliver.
 */
function roundSwrPct(rateDec: number): number {
  return Math.round(rateDec * 200) / 2 // → percent rounded to 0.5
}

export function PlanSuccessReadout({
  successRate,
  medianDepletionAge,
  lifeExp,
  paths,
  maxSafeRate,
  confidence,
  swrPaths,
  withdrawalMode,
}: Props) {
  const { t } = useTranslation(['common', 'charts'])
  const locale = useCountryLocale()
  const pct = Math.round(successRate * 100)
  // Binomial sampling error on the success share at this path count, rounded to whole
  // pp (the resolution the verdict already implies). Honest framing: the headline % is
  // an estimate from a finite simulation, not an exact figure.
  const sePp = Math.round(binomialSePp(successRate, paths))
  const confPct = Math.round(confidence * 100)
  const pillClass = successPillClass(successRate)

  // This measures portfolio survival only — not whether the income is adequate,
  // taxes are right, or the state pension fills the gap. Keep the language factual.
  const verdictParams = { age: lifeExp, pct, count: paths }
  const verdict =
    successRate >= 0.7
      ? t('charts:planSuccessReadout.verdictGood', verdictParams)
      : medianDepletionAge !== null
        ? t('charts:planSuccessReadout.verdictPoorDepletion', {
            ...verdictParams,
            depletion: medianDepletionAge,
          })
        : t('charts:planSuccessReadout.verdictPoor', verdictParams)

  const swrRate = maxSafeRate === null ? null : fmt.decimal(roundSwrPct(maxSafeRate), 1, locale)
  const swrParams = { conf: confPct, rate: swrRate, count: swrPaths }
  const swrText =
    swrRate === null
      ? t('charts:planSuccessReadout.swrNone', { conf: confPct })
      : withdrawalMode === 'fixedRate'
        ? t('charts:planSuccessReadout.swrFixed', swrParams)
        : t('charts:planSuccessReadout.swrAmortized', swrParams)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        marginTop: 12,
        padding: '10px 12px',
        background: 'var(--bg-2)',
        border: '1px solid var(--hair)',
        borderRadius: 6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className={`pill ${pillClass}`}>{t('charts:planSuccess.pill', { pct })}</span>
        {sePp > 0 && (
          <span
            className="num"
            style={{ fontSize: 12, color: 'var(--muted)' }}
            title={t('charts:planSuccess.sampling', { count: paths })}
          >
            {t('charts:planSuccess.samplingValue', { se: sePp })}
          </span>
        )}
        <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{verdict}</span>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          borderTop: '1px dashed var(--hair)',
          paddingTop: 8,
        }}
      >
        <span className={`pill ${swrRate === null ? 'pill-warn' : 'pill-info'}`}>
          {swrRate === null
            ? t('charts:planSuccessReadout.swrNa')
            : t('charts:planSuccessReadout.swrPill', { rate: swrRate })}
        </span>
        <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{swrText}</span>
      </div>
    </div>
  )
}
