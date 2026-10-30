/**
 * A translatable message: a catalog key plus interpolation params. `src/lib` is
 * i18n-free (it feeds the Monte Carlo worker), so functions here that produce
 * user-facing text return descriptors; components resolve them with `tMsg()`
 * from `src/i18n/msg.ts`. Numbers/currency in `params` are pre-formatted via
 * `format.ts` — digits follow the country locale, not the UI language.
 */
export interface MsgDescriptor {
  /** Namespaced catalog key, e.g. `'charts:verdict.onTrack'`. */
  key: string
  params?: Record<string, string | number>
}

export function msg(key: string, params?: Record<string, string | number>): MsgDescriptor {
  return params ? { key, params } : { key }
}
