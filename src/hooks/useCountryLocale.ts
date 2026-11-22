import { getCountry } from '../lib/countries'
import { useAppStore } from '../store/useAppStore'

/** BCP-47 locale of the active country's currency: digits follow the country, not the UI language. */
export function useCountryLocale(): string {
  return useAppStore((s) => getCountry(s.countryId).currency.locale)
}
