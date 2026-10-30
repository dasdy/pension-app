import common from './common.json'

/**
 * Ukrainian catalogs — loaded lazily via `import('./locales/uk')` so they ship as a
 * separate chunk. Namespaces still listed in `PENDING_NAMESPACES` (parity.test.ts)
 * are intentionally absent and fall back to English.
 */
export const uk = { common }
