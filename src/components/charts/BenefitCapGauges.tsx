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
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5, margin: 0 }}>
        How much of {countryName}&apos;s annual contribution perks your current monthly payments
        capture. Subsidy bars are free state money — top up to fill them; the deduction-pool bar is
        your unused tax-deductible headroom (today&apos;s money).
      </p>
      {rows.map((r) => (
        <GaugeRow key={r.id} row={r} currency={currency} />
      ))}
    </div>
  )
}

function GaugeRow({ row, currency }: { row: BenefitGaugeRow; currency: CurrencyDef }) {
  const { t } = useTranslation()
  const label = tMsg(t, row.label)
  const pct = Math.round(row.fillPct)
  const full = row.fillPct >= 99.5
  // Subsidies are free money you want full; deduction headroom is neutral.
  const pillClass = row.kind === 'subsidy' ? (full ? 'pill-good' : 'pill-warn') : 'pill-info'
  const fillColor = row.kind === 'subsidy' ? (full ? 'var(--sage)' : 'var(--warn)') : 'var(--blue)'

  const caption =
    row.kind === 'deduction'
      ? `${fmt.money(row.used, currency)} of ${fmt.money(row.cap, currency)} deducted · refund ≈ ${fmt.money(row.refundAnnual, currency)}/yr`
      : `${fmt.money(row.used, currency)} of ${fmt.money(row.cap, currency)} captured per year`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{label}</span>
        <span className={`pill ${pillClass}`}>{pct}%</span>
      </div>
      <figure className="waterfall-bar-track" aria-label={`${label}: ${pct}% of cap, ${caption}`}>
        <div
          className="waterfall-bar-fill"
          style={{ width: `${Math.max(0, Math.min(100, row.fillPct))}%`, background: fillColor }}
        />
      </figure>
      <span className="num" style={{ fontSize: 11, color: 'var(--muted)' }}>
        {caption}
      </span>
    </div>
  )
}
