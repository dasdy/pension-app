import charts from './charts.json'
import common from './common.json'
import dashboard from './dashboard.json'
import inputs from './inputs.json'

/**
 * Ukrainian catalogs — loaded lazily via `import('./locales/uk')` so they ship as a
 * separate chunk. Namespaces still listed in `PENDING_NAMESPACES` (parity.test.ts)
 * are absent or partial and fall back to English key by key (`charts` so far holds
 * only the Dashboard readouts).
 */
export const uk = { common, inputs, dashboard, charts }
