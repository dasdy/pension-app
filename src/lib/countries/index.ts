import type { AppState } from '../types'
import { cz } from './cz'
import type { CountryProfile } from './types'
import { ua } from './ua'
import { uk } from './uk'

export type { ContractorMode, CountryProfile, CurrencyDef, ProductDef } from './types'

/**
 * All supported countries, in display order. The first entry is the default
 * country used on a fresh install (no persisted state).
 */
export const COUNTRIES: CountryProfile[] = [cz, uk, ua]

const BY_ID: Record<string, CountryProfile> = Object.fromEntries(
  COUNTRIES.map((c) => [c.id, c]),
)

export const DEFAULT_COUNTRY_ID = COUNTRIES[0]!.id

export function getCountry(id: string): CountryProfile {
  return BY_ID[id] ?? COUNTRIES[0]!
}

export function getCountryFromState(state: Pick<AppState, 'countryId'>): CountryProfile {
  return getCountry(state.countryId)
}
