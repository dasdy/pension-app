import type { TFunction } from 'i18next'
import type { MsgDescriptor, MsgParams } from '../lib/msg'

export type { MsgDescriptor } from '../lib/msg'

type UntypedT = (key: string, params?: Record<string, string | number>) => string

/**
 * Resolve a lib-produced descriptor, or a bare runtime key (e.g. a country-profile
 * `nameKey`) plus params, with `t`. The typed `t` only accepts literal catalog
 * keys; runtime keys are plain strings, so this is the one sanctioned cast.
 * Nested descriptor params resolve first. Missing keys still throw in dev/test
 * via the `missingKeyHandler` in `./index.ts`.
 */
export function tMsg(t: TFunction, d: MsgDescriptor | string, params?: MsgParams): string {
  const { key, params: p } = typeof d === 'string' ? { key: d, params } : d
  let resolved: Record<string, string | number> | undefined
  if (p) {
    resolved = {}
    for (const [name, value] of Object.entries(p)) {
      resolved[name] = typeof value === 'object' ? tMsg(t, value) : value
    }
  }
  return (t as unknown as UntypedT)(key, resolved)
}
