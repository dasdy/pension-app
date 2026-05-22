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

/** ECB medium-term inflation target — sensible default for all eurozone countries. */
export const EU_INFLATION_DEFAULT = 0.02

/** Conservative drawdown-phase return assumption — shared across EUR profiles. */
export const EU_RETIREMENT_RETURN_DEFAULT = 0.03

/**
 * AR(1) inflation-noise default for eurozone countries (Monte Carlo only).
 * Rough fit to HICP 2000–2024: ~1.2% annual σ, moderate persistence.
 */
export const EU_INFLATION_VOLATILITY = { sigma: 0.012, persistence: 0.5 }

/**
 * Generic brokerage product (global equity index funds via an EU broker).
 * Country files spread this and override `defaultTaxRate`, `note`, and
 * `infoWithdrawTax` with the local capital-gains regime.
 */
export function brokerageProduct(
  overrides: Partial<ProductDef> & Pick<ProductDef, 'key'>,
): ProductDef {
  return {
    name: 'Brokerage (stocks / ETFs)',
    shortName: 'Brokerage',
    accent: '#4a6b8a',
    taxCategory: 'taxable',
    defaultMonthly: 200,
    defaultReturnRate: 0.07,
    defaultFees: 0.002, // passive global-equity ETF (e.g. IWDA ≈ 0.20% TER)
    defaultTaxRate: 0.19,
    defaultAllocationShare: 0.35,
    factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
    note: 'Self-directed ETF / stock portfolio',
    info: {
      title: 'Brokerage (stocks / ETFs)',
      body: 'Self-directed portfolio at an EU broker (Degiro, Trade Republic, Interactive Brokers). Most flexible long-term bucket — no contribution cap, no withdrawal age. Most local capital-gains regimes tax realised gains on top of any product-specific wrapper.',
    },
    infoReturnRate: {
      title: 'Brokerage — expected annual return',
      body: 'Global equity index funds historically deliver <strong>6–9% nominal</strong> (~5–7% real) in EUR over the long run. Year-to-year swings of ±15–25% are normal — the average only shows up over 15+ year horizons.',
    },
    ...overrides,
  }
}

/**
 * Generic bank deposits product (savings / term deposit).
 * Override `defaultTaxRate`, `defaultReturnRate`, and `infoWithdrawTax` with
 * the local withholding-tax regime.
 */
export function bankDepositsProduct(
  overrides: Partial<ProductDef> & Pick<ProductDef, 'key'>,
): ProductDef {
  return {
    name: 'Bank deposits',
    shortName: 'Deposits',
    accent: '#6b7280',
    taxCategory: 'taxable',
    defaultMonthly: 100,
    defaultReturnRate: 0.02,
    defaultFees: 0, // savings accounts charge no TER
    defaultTaxRate: 0.19,
    defaultAllocationShare: 0.05,
    factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
    note: 'Interest taxed at local withholding rate',
    info: {
      title: 'Bank deposits',
      body: 'Savings or term-deposit accounts at a licensed EU bank, covered by the deposit-guarantee scheme up to <strong>€100 000</strong> per institution. Easy access and capital-safe; rates rarely beat inflation over decades. Useful for the emergency buffer, not as a long-term retirement engine.',
    },
    infoReturnRate: {
      title: 'Bank deposits — expected return',
      body: 'Eurozone deposit rates track the ECB deposit-facility rate: <strong>0–3.5%</strong> in recent years, almost always below inflation over long horizons.',
    },
    ...overrides,
  }
}
