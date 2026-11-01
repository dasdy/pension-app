import { useTranslation } from 'react-i18next'
import { getCountry } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'

export function RealToggle() {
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
      >
        {t('money.today', { symbol })}
      </button>
      <button
        type="button"
        className={`rt-btn ${!realMode ? 'on' : ''}`}
        aria-pressed={!realMode}
        onClick={() => setRealMode(false)}
      >
        {t('money.future', { symbol })}
      </button>
    </fieldset>
  )
}
