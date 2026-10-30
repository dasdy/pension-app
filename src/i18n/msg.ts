import type { Namespace, TFunction } from 'i18next'
import type { MsgDescriptor } from '../lib/msg'

export type { MsgDescriptor } from '../lib/msg'

type UntypedT = (key: string, params?: Record<string, string | number>) => string

/**
 * Resolve a lib-produced descriptor (or any runtime-built key) with `t`. The
 * typed `t` only accepts literal catalog keys; descriptor keys are plain strings,
 * so this is the one sanctioned cast. Missing keys still throw in dev/test via
 * the `missingKeyHandler` in `./index.ts`.
 */
export function tMsg<N extends Namespace>(t: TFunction<N>, d: MsgDescriptor): string {
  return (t as unknown as UntypedT)(d.key, d.params)
}
