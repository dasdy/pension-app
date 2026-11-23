import type { CurrencyDef } from '../../lib/countries/types'
import type { BenefitGaugeRow } from '../../lib/benefitGauges'
import { fmt } from '../../lib/format'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'

interface Props {
  rows: BenefitGaugeRow[]
  /** Country name, for the intro line. */
  countryName: string
  currency: CurrencyDef
}

/**
 * Fill gauges for the active country's contribution-benefit caps (data from
 * `benefitGauges`): how much of each annual deduction pool / state-bonus band
 * this year's contributions actually use, so a user can see free money left on
 * the table. Today's-money snapshot — independent of the real/nominal toggle.
 */
export function BenefitCapGauges({ rows, countryName, currency }: Props) {
  const { t } = useTranslation(['common', 'charts'])
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5, margin: 0 }}>
        {t('charts:benefitGauges.intro', { country: countryName })}
      </p>
      {rows.map((r) => (
        <GaugeRow key={r.id} row={r} currency={currency} />
      ))}
    </div>
  )
}

function GaugeRow({ row, currency }: { row: BenefitGaugeRow; currency: CurrencyDef }) {
  const { t } = useTranslation(['common', 'charts'])
  const label = tMsg(t, row.label)
  const pct = Math.round(row.fillPct)
  const full = row.fillPct >= 99.5
  // Subsidies are free money you want full; deduction headroom is neutral.
  const pillClass = row.kind === 'subsidy' ? (full ? 'pill-good' : 'pill-warn') : 'pill-info'
  const fillColor = row.kind === 'subsidy' ? (full ? 'var(--sage)' : 'var(--risk)') : 'var(--blue)'

  const amounts = {
    used: fmt.money(row.used, currency),
    cap: fmt.money(row.cap, currency),
    refund: fmt.money(row.refundAnnual, currency),
  }
  const caption =
    row.kind === 'deduction'
      ? t('charts:benefitGauges.captionDeduction', amounts)
      : t('charts:benefitGauges.captionSubsidy', amounts)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{label}</span>
        <span className={`pill ${pillClass}`}>{pct}%</span>
      </div>
      <figure
        className="waterfall-bar-track"
        aria-label={t('charts:benefitGauges.aria', { label, pct, caption })}
      >
        <div
          className="waterfall-bar-fill"
          style={{ width: `${Math.max(0, Math.min(100, row.fillPct))}%`, background: fillColor }}
        />
      </figure>
      <span className="num" style={{ fontSize: 12, color: 'var(--muted)' }}>
        {caption}
      </span>
    </div>
  )
}
