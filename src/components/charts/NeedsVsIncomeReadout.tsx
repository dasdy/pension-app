import type { CurrencyDef } from '../../lib/countries/types'
import type { NeedsVsIncome } from '../../lib/needsVsIncome'
import { fmt } from '../../lib/format'
import { coveragePillClass } from '../../lib/chartVerdicts'

interface Props extends NeedsVsIncome {
  /** Real vs nominal framing — `need`/`income` are already in the active money mode. */
  realMode: boolean
  currency: CurrencyDef
}

/**
 * How the user's projected retirement income compares to *their own* modelled spend
 * target (not the generic living-standard bands). Numbers come from `needsVsIncome`,
 * so they always agree with the FI target / goal-seek view of "need".
 */
export function NeedsVsIncomeReadout({
  need,
  income,
  surplus,
  coverageRatio,
  coversNeed,
  basis,
  realMode,
  currency,
}: Props) {
  const pct = Math.round(coverageRatio * 100)
  const fillPct = Math.max(0, Math.min(100, pct))
  const pillClass = coveragePillClass(coverageRatio)
  const moneyLabel = realMode ? "today's money" : `future ${currency.symbol}`
  const needLabel = basis === 'lean' ? 'necessary spending' : "today's lifestyle"

  const verdict =
    need <= 0
      ? 'Set a spending target in the inputs to see whether your plan covers it.'
      : coversNeed
        ? `Projected income covers your ${needLabel} with ${fmt.moneyShort(
            surplus,
            currency,
          )}/mo to spare (${moneyLabel}).`
        : `Projected income falls ${fmt.moneyShort(
            -surplus,
            currency,
          )}/mo short of your ${needLabel} (${moneyLabel}).`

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
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
      >
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>
          Your need <span className="num">{fmt.moneyShort(need, currency)}</span> · projected{' '}
          <span className="num">{fmt.moneyShort(income, currency)}</span>
        </span>
        {need > 0 && <span className={`pill ${pillClass}`}>{pct}% covered</span>}
      </div>
      {need > 0 && (
        <div
          className="waterfall-bar-track"
          role="img"
          aria-label={`Projected income covers ${pct}% of your modelled need`}
        >
          <div
            className="waterfall-bar-fill"
            style={{
              width: `${fillPct}%`,
              background: coversNeed ? 'var(--sage)' : 'var(--warn)',
            }}
          />
        </div>
      )}
      <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{verdict}</span>
    </div>
  )
}
