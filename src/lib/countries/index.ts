import type { AppState } from '../types'
import { ca } from './ca'
import { cz } from './cz'
import { de } from './de'
import { es } from './es'
import { hr } from './hr'
import { nl } from './nl'
import { pl } from './pl'
import { pt } from './pt'
import type { CountryProfile } from './types'
import { ua } from './ua'
import { uk } from './uk'
import { us } from './us'

export type { ContractorMode, CountryProfile, CurrencyDef, ProductDef } from './types'

/**
 * All supported countries, in alphabetical (display) order. `DEFAULT_COUNTRY_ID`
 * is pinned to 'cz' independently so fresh installs still land on Czech Republic
 * — the dropdown order is purely UX.
 */
export const COUNTRIES: CountryProfile[] = [ca, hr, cz, de, nl, pl, pt, es, ua, uk, us]

const BY_ID: Record<string, CountryProfile> = Object.fromEntries(COUNTRIES.map((c) => [c.id, c]))

export const DEFAULT_COUNTRY_ID = 'cz'

export function getCountry(id: string): CountryProfile {
  return BY_ID[id] ?? BY_ID[DEFAULT_COUNTRY_ID]
}

export function getCountryFromState(state: Pick<AppState, 'countryId'>): CountryProfile {
  return getCountry(state.countryId)
}
