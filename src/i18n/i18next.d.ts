import 'i18next'
import type { en } from './locales/en'

// Types `t()` keys against the English catalogs, so `t('common:tabs.faq')` is
// compile-checked. Data-driven keys (country profiles, lib descriptors) are plain
// strings and go through `tMsg()`; the catalog-coverage unit tests check those.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: typeof en
  }
}
