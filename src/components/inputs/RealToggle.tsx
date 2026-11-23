import { useTranslation } from 'react-i18next'
import { getCountry } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'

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
    <fieldset className="real-toggle">
      <legend className="sr-only">{t('money.legend')}</legend>
      <button
        type="button"
        className={`rt-btn ${realMode ? 'on' : ''}`}
        aria-pressed={realMode}
        onClick={() => setRealMode(true)}
        aria-label={compact ? t('money.today', { symbol }) : undefined}
      >
        {compact ? t('money.todayShort') : t('money.today', { symbol })}
      </button>
      <button
        type="button"
        className={`rt-btn ${!realMode ? 'on' : ''}`}
        aria-pressed={!realMode}
        onClick={() => setRealMode(false)}
        aria-label={compact ? t('money.future', { symbol }) : undefined}
      >
        {compact ? t('money.futureShort') : t('money.future', { symbol })}
      </button>
    </fieldset>
  )
}
