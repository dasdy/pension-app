import type { CurrencyDef, ProductDef } from './types'

/**
 * Shared bits for euro-zone country profiles. Countries spread these into
 * their `CountryProfile` and override per-country specifics (locale, tax
 * rates, copy). Keeps the four EUR profiles consistent on the bits that
 * really should look the same (currency, ECB inflation target).
 */

export const EUR = (locale: string): CurrencyDef => ({
  code: 'EUR',
  symbol: '€',
  symbolPosition: 'prefix',
  locale,
})

/** Conservative drawdown-phase return assumption — shared across EUR profiles. */
export const EU_RETIREMENT_RETURN_DEFAULT = 0.03

/**
 * AR(1) inflation-noise default for eurozone countries (Monte Carlo only).
 * Rough fit to HICP 2000–2024: ~1.2% annual σ, moderate persistence.
 */
export const EU_INFLATION_VOLATILITY = { sigma: 0.012, persistence: 0.5 }

/**
 * Generic brokerage product (global equity index funds via an EU broker).
 * Country files spread this and override `defaultTaxRate`, `noteKey` (required), and
 * `infoWithdrawTax` with the local capital-gains regime.
 */
export function brokerageProduct(
  overrides: Partial<ProductDef> & Pick<ProductDef, 'key' | 'noteKey'>,
): ProductDef {
  return {
    nameKey: 'countries:eu.products.brokerage.name',
    shortNameKey: 'countries:eu.products.brokerage.shortName',
    accent: '#4a6b8a',
    taxCategory: 'taxable',
    defaultMonthly: 200,
    defaultReturnRate: 0.07,
    defaultFees: 0.002, // passive global-equity ETF (e.g. IWDA ≈ 0.20% TER)
    defaultTaxRate: 0.19,
    defaultAllocationShare: 0.35,
    factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
    info: { key: 'countries:eu.products.brokerage.info' },
    infoReturnRate: { key: 'countries:eu.products.brokerage.infoReturnRate' },
    ...overrides,
  }
}

/**
 * Generic bank deposits product (savings / term deposit).
 * Override `defaultTaxRate`, `defaultReturnRate`, and `infoWithdrawTax` with
 * the local withholding-tax regime.
 */
export function bankDepositsProduct(
  overrides: Partial<ProductDef> & Pick<ProductDef, 'key' | 'noteKey'>,
): ProductDef {
  return {
    nameKey: 'countries:eu.products.bankDeposits.name',
    shortNameKey: 'countries:eu.products.bankDeposits.shortName',
    accent: '#6b7280',
    taxCategory: 'taxable',
    defaultMonthly: 100,
    defaultReturnRate: 0.02,
    defaultFees: 0, // savings accounts charge no TER
    defaultTaxRate: 0.19,
    defaultAllocationShare: 0.05,
    factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
    info: { key: 'countries:eu.products.bankDeposits.info' },
    infoReturnRate: { key: 'countries:eu.products.bankDeposits.infoReturnRate' },
    ...overrides,
  }
}
