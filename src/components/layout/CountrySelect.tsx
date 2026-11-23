import { useTranslation } from 'react-i18next'
import { COUNTRIES } from '../../lib/countries'
import { countryName } from '../../i18n/countryText'
import { useAppStore } from '../../store/useAppStore'

/**
 * The country `<select>` (flag + localized name). With `id`, a visible `<label htmlFor={id}>`
 * elsewhere names it (the mobile menu); without, it carries its own accessible name (top bar).
 */
export function CountrySelect({ id }: { id?: string }) {
  const { t } = useTranslation()
  const countryId = useAppStore((s) => s.countryId)
  const setCountry = useAppStore((s) => s.setCountry)
  return (
    <label className="country-picker" aria-label={id ? undefined : t('country.label')}>
      <select id={id} value={countryId} onChange={(e) => setCountry(e.target.value)}>
        {COUNTRIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.flag ? `${c.flag} ` : ''}
            {countryName(t, c)}
          </option>
        ))}
      </select>
    </label>
  )
}
