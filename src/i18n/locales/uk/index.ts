import assumptions from './assumptions.json'
import charts from './charts.json'
import common from './common.json'
import countries from './countries.json'
import dashboard from './dashboard.json'
import faq from './faq.json'
import glossary from './glossary.json'
import info from './info.json'
import inputs from './inputs.json'

/**
 * Ukrainian catalogs — loaded lazily via `import('./locales/uk')` so they ship as a
 * separate chunk. Full parity with en (see parity.test.ts).
 */
export const uk = {
  common,
  inputs,
  dashboard,
  charts,
  info,
  glossary,
  countries,
  assumptions,
  faq,
}
