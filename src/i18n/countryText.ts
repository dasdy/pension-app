import type { TFunction } from 'i18next'
import type { CountryProfile, ProductDef } from '../lib/countries/types'
import { tMsg } from './msg'

/**
 * Resolvers for the country-profile name keys that many components render.
 * Profiles hold catalog keys, never prose (see `countries/types.ts`).
 */

export function countryName(t: TFunction, country: Pick<CountryProfile, 'nameKey'>): string {
  return tMsg(t, country.nameKey)
}

export function productName(t: TFunction, p: Pick<ProductDef, 'nameKey'>): string {
  return tMsg(t, p.nameKey)
}

export function productShortName(t: TFunction, p: Pick<ProductDef, 'shortNameKey'>): string {
  return tMsg(t, p.shortNameKey)
}

/** The state-pension program label (e.g. "state pension", "AOW") and the paying institution. */
export function statePensionText(
  t: TFunction,
  country: Pick<CountryProfile, 'statePensionLabelKey' | 'statePensionProviderKey'>,
): { programLabel: string; provider: string } {
  return {
    programLabel: tMsg(t, country.statePensionLabelKey),
    provider: tMsg(t, country.statePensionProviderKey),
  }
}
