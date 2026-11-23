import type { CurrencyDef } from '../../lib/countries/types'
import type { ModeDelta } from '../../lib/modeDelta'
import { fmt } from '../../lib/format'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import { ReadoutBox, ReadoutText } from './ReadoutBox'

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
  const { t } = useTranslation(['common', 'charts'])
  const gapPct = Math.round(inflationGapPct)
  const symbol = currency.symbol
  const hasGap = gapPct > 0 && rows.some((r) => r.real > 0 || r.nominal > 0)

  const verdictParams = { symbol, gap: gapPct, count: yearsToRetire }
  const verdict = !hasGap
    ? t('charts:modeDelta.empty')
    : realMode
      ? t('charts:modeDelta.verdictReal', verdictParams)
      : t('charts:modeDelta.verdictNominal', verdictParams)

  return (
    <ReadoutBox>
      <div className="mode-delta-grid">
        <div />
        <div className={realMode ? 'md-head is-active' : 'md-head'}>
          {t('money.today', { symbol })}
        </div>
        <div className={realMode ? 'md-head' : 'md-head is-active'}>
          {t('money.future', { symbol })}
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
      <ReadoutText foot>{verdict}</ReadoutText>
    </ReadoutBox>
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
  return (
    <>
      <div className="md-label">{label}</div>
      <div className={realMode ? 'num md-value is-active' : 'num md-value'}>
        {fmt.moneyShort(real, currency)}
      </div>
      <div className={realMode ? 'num md-value' : 'num md-value is-active'}>
        {fmt.moneyShort(nominal, currency)}
      </div>
    </>
  )
}
