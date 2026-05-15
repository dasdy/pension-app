import type { ProductKey } from './types'

export { DEFAULT_PRODUCT_ALLOCATION_MIX as DEFAULT_MIX } from './assumptionDefaults'

export interface ProductMeta {
  key: ProductKey
  name: string
  shortName: string
  accent: string
}

export const PRODUCTS: ProductMeta[] = [
  { key: 'stocks', name: 'Stocks (brokerage)', shortName: 'Stocks', accent: '#4a6b8a' },
  { key: 'dip', name: 'DIP', shortName: 'DIP', accent: '#c8553d' },
  { key: 'dps', name: 'DPS (supplem. pension)', shortName: 'DPS', accent: '#6b8e4e' },
  { key: 'savings', name: 'Stavební spoření', shortName: 'Stav. spoř', accent: '#d9a441' },
  { key: 'insurance', name: 'Životní pojištění', shortName: 'Život. poj', accent: '#8a6a9c' },
  { key: 'deposits', name: 'Bank deposits', shortName: 'Deposits', accent: '#6b7280' },
]

export const PRODUCT_KEYS = PRODUCTS.map((p) => p.key)
