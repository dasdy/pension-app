import type { Namespace, TFunction } from 'i18next'
import type { MsgDescriptor, MsgParams } from '../lib/msg'

export type { MsgDescriptor } from '../lib/msg'

type UntypedT = (key: string, params?: Record<string, string | number>) => string

/**
 * Resolve a lib-produced descriptor (or any runtime-built key) with `t`. The
 * typed `t` only accepts literal catalog keys; descriptor keys are plain strings,
 * so this is the one sanctioned cast. Nested descriptor params resolve first.
 * Missing keys still throw in dev/test via the `missingKeyHandler` in `./index.ts`.
 */
export function tMsg<N extends Namespace>(t: TFunction<N>, d: MsgDescriptor): string {
  let params: Record<string, string | number> | undefined
  if (d.params) {
    params = {}
    for (const [name, value] of Object.entries(d.params)) {
      params[name] = typeof value === 'object' ? tMsg(t, value) : value
    }
  }
  return (t as unknown as UntypedT)(d.key, params)
}

/** `tMsg` for a bare runtime key (e.g. a country-profile `nameKey`). */
export function tk<N extends Namespace>(t: TFunction<N>, key: string, params?: MsgParams): string {
  return tMsg(t, params ? { key, params } : { key })
}
