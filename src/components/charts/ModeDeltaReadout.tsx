import type { CurrencyDef } from '../../lib/countries/types'
import type { ModeDelta } from '../../lib/modeDelta'
import { fmt } from '../../lib/format'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'

interface Props extends ModeDelta {
  /** Which money basis the rest of the page is currently showing. */
  realMode: boolean
  currency: CurrencyDef
}

/**
 * Makes the Today's / Future money toggle concrete: a side-by-side table of the
 * same headline figures in both bases, plus a one-line explanation that the whole
 * gap is just compounded inflation to retirement (no extra wealth). Numbers come
 * from `modeDelta`, so they always agree with the dashboard headlines.
 */
export function ModeDeltaReadout({
  rows,
  inflationGapPct,
  yearsToRetire,
  realMode,
  currency,
}: Props) {
  const { t } = useTranslation()
  const gapPct = Math.round(inflationGapPct)
  const symbol = currency.symbol
  const hasGap = gapPct > 0 && rows.some((r) => r.real > 0 || r.nominal > 0)

  const verdict = !hasGap
    ? `Nothing to compare yet — add contributions or a longer horizon and the two money bases will diverge.`
    : realMode
      ? `You're viewing today's ${symbol} (real purchasing power). The same plan in future ${symbol} shows numbers about ${gapPct}% larger — that's ${yearsToRetire} years of inflation inflating the sticker price, not extra spending power.`
      : `You're viewing future ${symbol} (the sticker numbers at retirement). They run about ${gapPct}% above today's ${symbol}; switch the toggle to see what that buys in today's prices after ${yearsToRetire} years of inflation.`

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
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: '4px 12px' }}>
        <div style={{ color: 'var(--muted)', fontSize: 10, textTransform: 'uppercase' }} />
        <div
          style={{
            color: realMode ? 'var(--ink)' : 'var(--muted)',
            fontSize: 10,
            textTransform: 'uppercase',
            textAlign: 'right',
            fontWeight: realMode ? 700 : 400,
          }}
        >
          Today's {symbol}
        </div>
        <div
          style={{
            color: realMode ? 'var(--muted)' : 'var(--ink)',
            fontSize: 10,
            textTransform: 'uppercase',
            textAlign: 'right',
            fontWeight: realMode ? 400 : 700,
          }}
        >
          Future {symbol}
        </div>
        {rows.map((r) => (
          <FragmentRow
            key={r.key}
            label={tMsg(t, r.label)}
            real={r.real}
            nominal={r.nominal}
            realMode={realMode}
            currency={currency}
          />
        ))}
      </div>
      <p
        style={{
          fontSize: 12,
          color: 'var(--ink-2)',
          lineHeight: 1.5,
          margin: 0,
          borderTop: '1px dashed var(--hair)',
          paddingTop: 8,
        }}
      >
        {verdict}
      </p>
    </div>
  )
}

function FragmentRow({
  label,
  real,
  nominal,
  realMode,
  currency,
}: {
  label: string
  real: number
  nominal: number
  realMode: boolean
  currency: CurrencyDef
}) {
  const active = { fontWeight: 600, color: 'var(--ink)' as const }
  const dim = { fontWeight: 400, color: 'var(--muted)' as const }
  return (
    <>
      <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>{label}</div>
      <div
        className="num"
        style={{ fontSize: 13, textAlign: 'right', ...(realMode ? active : dim) }}
      >
        {fmt.moneyShort(real, currency)}
      </div>
      <div
        className="num"
        style={{ fontSize: 13, textAlign: 'right', ...(realMode ? dim : active) }}
      >
        {fmt.moneyShort(nominal, currency)}
      </div>
    </>
  )
}
