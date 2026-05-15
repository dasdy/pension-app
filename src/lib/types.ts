export type ProductKey =
  | 'stocks'
  | 'dip'
  | 'dps'
  | 'savings'
  | 'insurance'
  | 'deposits'

export interface ProductConfig {
  monthly: number
  returnRate: number
  taxRate: number
  note: string
}

export type CrisisType = 'mild' | 'severe' | 'dotcom' | 'stagflation' | 'covid'

export interface McCrisis {
  enabled: boolean
  type: CrisisType
  age: number
}

export type TornadoMode = 'portfolio' | 'pension'

export interface AppState {
  currentAge: number
  retireAge: number
  lifeExp: number
  salary: number
  necessaryExpenses: number
  inflation: number
  retirementReturn: number
  realMode: boolean
  statePension: number
  scaleContributionsWithInflation: boolean
  scaleSalaryWithInflation: boolean
  mcCrisis: McCrisis
  tornadoMode: TornadoMode
  products: Record<ProductKey, ProductConfig>
}

export interface SeriesPoint {
  year: number
  age: number
  phase: 'accumulation' | 'drawdown'
  balances: Record<ProductKey, number>
  total: number
  /** Own + state bonus invested this year (accumulation only), nominal Kč */
  annualInvested?: number
  /** Expected gross salary this age, nominal Kč (accumulation only) */
  salaryGrossMonthly?: number
}

export interface Summary {
  yearsToRetire: number
  yearsInRetirement: number
  totalContribMonthly: number
  stateContribCum: number
  portfolioNom: number
  monthlyGrossNom: number
  afterTaxNom: number
  stateNom: number
  totalMonthlyNom: number
  fvByProduct: Record<ProductKey, number>
  portfolioReal: number
  afterTaxReal: number
  stateReal: number
  totalMonthlyReal: number
  fvByProductReal: Record<ProductKey, number>
  series: SeriesPoint[]
}

export interface PickedSummary {
  portfolio: number
  afterTax: number
  state: number
  total: number
  fvByProduct: Record<ProductKey, number>
  series: SeriesPoint[]
}
