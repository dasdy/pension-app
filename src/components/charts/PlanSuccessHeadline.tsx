import { useTranslation } from 'react-i18next'
import { binomialSePp } from '../../lib/stats'
import { successPillClass } from '../../lib/chartVerdicts'
import { MC_PATH_COUNT } from '../../lib/mcConfig'
import { INFO } from '../../lib/info'
import { InfoBtn } from '../inputs/InfoBtn'

interface Props {
  /** Share of simulated paths whose pot survives to `lifeExp` (0–1). Null while the first run is in flight. */
  successRate: number | null
  medianDepletionAge: number | null
  lifeExp: number
  /** Number of Monte Carlo paths behind the success share. */
  paths: number
  /** A newer input is being recomputed and the shown figure is from a prior input — dim it. */
  stale?: boolean
}

/**
 * The Dashboard hero's lead: reframes the deterministic KPIs below it as one scenario by putting the
 * Monte Carlo plan-success probability first. Portfolio-survival only (not income adequacy or tax) —
 * language kept factual, matching `PlanSuccessReadout`.
 */
export function PlanSuccessHeadline({
  successRate,
  medianDepletionAge,
  lifeExp,
  paths,
  stale,
}: Props) {
  const { t } = useTranslation(['common', 'charts'])
  const containerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    padding: '10px 12px',
    background: 'var(--bg-2)',
    border: '1px solid var(--hair)',
    borderRadius: 6,
    opacity: stale ? 0.6 : 1,
    transition: 'opacity 0.2s ease',
  } as const

  if (successRate === null) {
    return (
      <div style={containerStyle}>
        <span style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
          {t('charts:planSuccess.simulating', { count: MC_PATH_COUNT })}
        </span>
      </div>
    )
  }

  const pct = Math.round(successRate * 100)
  // Binomial sampling error on the success share, rounded to whole pp — the headline % is an estimate
  // from a finite simulation, not an exact figure.
  const sePp = Math.round(binomialSePp(successRate, paths))
  const pillClass = successPillClass(successRate)

  const verdictParams = { count: paths, age: lifeExp, pct, depletion: medianDepletionAge ?? '' }
  const verdict = t(
    successRate >= 0.7
      ? 'charts:planSuccess.verdictGood'
      : medianDepletionAge !== null
        ? 'charts:planSuccess.verdictPoorDepletion'
        : 'charts:planSuccess.verdictPoor',
    verdictParams,
  )

  return (
    <div style={containerStyle}>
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
      <InfoBtn info={INFO.simulations} />
    </div>
  )
}
