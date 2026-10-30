/**
 * A translatable message: a catalog key plus interpolation params. `src/lib` is
 * i18n-free (it feeds the Monte Carlo worker), so functions here that produce
 * user-facing text return descriptors; components resolve them with `tMsg()`
 * from `src/i18n/msg.ts`. Numbers/currency in `params` are pre-formatted via
 * `format.ts` — digits follow the country locale, not the UI language. A param
 * may itself be a descriptor (e.g. a product-name key), resolved first.
 */
export interface MsgDescriptor {
  /** Namespaced catalog key, e.g. `'charts:verdict.onTrack'`. */
  key: string
  params?: MsgParams
}

export type MsgParams = Record<string, string | number | MsgDescriptor>

export function msg(key: string, params?: MsgParams): MsgDescriptor {
  return params ? { key, params } : { key }
}
