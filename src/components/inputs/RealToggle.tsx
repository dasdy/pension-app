import { useTranslation } from 'react-i18next'
import { getCountry } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'
import { SegmentedToggle } from './SegmentedToggle'

/**
 * `compact` (the mobile app bar) shows the labels without the currency symbol, so the full app
 * name fits beside it; the accessible name keeps the symbol ("Today's Kč").
 */
export function RealToggle({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  const realMode = useAppStore((s) => s.realMode)
  const setRealMode = useAppStore((s) => s.setRealMode)
  const countryId = useAppStore((s) => s.countryId)
  const symbol = getCountry(countryId).currency.symbol

  return (
    <SegmentedToggle
      legend={t('money.legend')}
      value={realMode}
      onChange={setRealMode}
      options={[
        {
          value: true,
          label: compact ? t('money.todayShort') : t('money.today', { symbol }),
          ariaLabel: compact ? t('money.today', { symbol }) : undefined,
        },
        {
          value: false,
          label: compact ? t('money.futureShort') : t('money.future', { symbol }),
          ariaLabel: compact ? t('money.future', { symbol }) : undefined,
        },
      ]}
    />
  )
}
