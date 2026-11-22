import type { MonteCarloResult } from '../../lib/monteCarlo'
import { crisisNegligible, crisisPillClass } from '../../lib/chartVerdicts'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import { fmt } from '../../lib/format'
import { useCountryLocale } from '../../hooks/useCountryLocale'

interface Props {
  /** Crisis-on Monte Carlo run (`mc.run`). */
  crisis: MonteCarloResult
  /** Crisis-off baseline sharing the same RNG seed (`mc.runNoCrisis`). */
  baseline: MonteCarloResult
  lifeExp: number
}

/**
 * Quantifies what the modelled crisis costs by diffing the crisis-on run against a same-seed
 * crisis-off baseline (so the difference is a pure crisis effect, not Monte-Carlo sampling noise).
 * Reports the drop in portfolio-survival rate and any shift in the median depletion age. Like
 * `PlanSuccessReadout`, this is portfolio-survival only — not income adequacy or the state pension.
 */
export function CrisisCostReadout({ crisis, baseline, lifeExp }: Props) {
  const { t } = useTranslation(['common', 'charts'])
  const locale = useCountryLocale()
  const n = crisis.N
  const basePct = Math.round(baseline.successRate * 100)
  const crisisPct = Math.round(crisis.successRate * 100)
  // Each path is 1/N of the rate (0.5pp at N=200); round the gap to that native resolution.
  const dropPp = Math.round((baseline.successRate - crisis.successRate) * n) / (n / 100)
  const negligible = crisisNegligible(dropPp)
  const dropLabel = fmt.decimal(dropPp, dropPp % 1 === 0 ? 0 : 1, locale)

  const pillClass = crisisPillClass(dropPp)
  const presetLabel = tMsg(t, crisis.preset.labelKey)

  const verdict = negligible
    ? t('charts:crisisCost.negligible', {
        preset: presetLabel,
        age: lifeExp,
        pct: basePct,
        count: n,
      })
    : t('charts:crisisCost.cuts', {
        preset: presetLabel,
        age: lifeExp,
        basePct,
        crisisPct,
        count: n,
        drop: dropLabel,
      })

  // Median-depletion-age shift, only when the crisis pushes the median path into (earlier) depletion.
  let depletionNote: string | null = null
  if (!negligible && crisis.medianDepletionAge !== null) {
    if (baseline.medianDepletionAge === null) {
      depletionNote = t('charts:crisisCost.newDepletion', {
        lifeExp,
        age: crisis.medianDepletionAge,
      })
    } else if (crisis.medianDepletionAge < baseline.medianDepletionAge) {
      depletionNote = t('charts:crisisCost.earlierDepletion', {
        from: baseline.medianDepletionAge,
        to: crisis.medianDepletionAge,
      })
    }
  }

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
        <span className={`pill ${pillClass}`}>
          {negligible
            ? t('charts:crisisCost.pillNegligible')
            : t('charts:crisisCost.pill', { drop: dropLabel })}
        </span>
        <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{verdict}</span>
      </div>
      {depletionNote && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            borderTop: '1px dashed var(--hair)',
            paddingTop: 8,
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>
            {depletionNote}
          </span>
        </div>
      )}
    </div>
  )
}
