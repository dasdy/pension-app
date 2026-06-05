/**
 * Short explanations and external links for jargon in info popovers and the
 * Assumptions page. Use `gl()` in HTML strings; use `<GlossaryLink>` in JSX.
 */
export type GlossaryTerm =
  | 'pit'
  | 'fx'
  | 'ar1'
  | 'glidepath'
  | 'cap'
  | 'monteCarlo'
  | 'sigma'
  | 'rho'
  | 'ceterisParibus'
  | 'annuity'
  | 'swr'
  | 'nominal'
  | 'drawdown'
  | 'sequenceOfReturns'
  | 'withholdingTax'
  | 'amortisation'
  | 'pmt'
  | 'replacementRate'
  | 'meansTested'
  | 'valorisation'
  | 'annuityPurchase'
  | 'progressiveBrackets'
  | 'marginalRate'
  | 'timeTest'
  | 'volatilityDrag'
  | 'ter'
  | 'cpi'
  | 'fi'
  | 'coastFi'
  // Canada
  | 'hisa'
  | 'basicPersonalAmount'
  | 'serviceCanada'
  | 'cpp'
  | 'ei'
  | 'rrsp'
  | 'tfsa'
  | 'cppSelfEmployed'
  | 'oas'
  | 'rrif'
  | 'pensionAdjustment'
  | 'dcPlan'
  | 'groupRrsp'
  | 'cdic'
  | 'gic'
  | 'dividendTaxCredit'
  | 'capitalGainsInclusion'
  // USA
  | 'fica'
  | 'caStateTax'
  | 'k401'
  | 'tradIra'
  | 'rothIra'
  | 'scheduleC'
  | 'seTax'
  | 'rmd'
  | 'fdic'
  | 'ltcg'
  | 'socialSecurity'
  | 'standardDeduction'
  | 'magi'
  | 'ordinaryIncome'
  | 'hysa'
  | 'cd'
  | 'treasurySecurities'
  // UK
  | 'niUk'
  | 'isa'
  | 'sipp'
  | 'lisa'
  | 'cgt'
  | 'personalAllowance'
  | 'class4Ni'
  | 'reliefAtSource'
  | 'annualAllowance'
  | 'personalSavingsAllowance'
  | 'autoEnrolment'
  | 'dwp'
  | 'selfAssessment'
  | 'statePensionUk'
  | 'gia'
  | 'dividendAllowance'
  | 'pcls'
  | 'netPayArrangement'
  | 'nsi'
  // Netherlands
  | 'niNl'
  | 'ib'
  | 'heffingskorting'
  | 'arbeidskorting'
  | 'zzp'
  | 'zelfstandigenaftrek'
  | 'mkbWinstvrijstelling'
  | 'zvw'
  | 'aow'
  | 'box3'
  | 'jaarruimte'
  | 'lijfrente'
  | 'heffingsvrijVermogen'
  | 'fictiefRendement'
  | 'werkelijkRendement'
  | 'kew'
  | 'factorA'
  | 'svb'
  | 'eenmanszaak'
  | 'belastingdienst'
  | 'box1'
  | 'aowPremie'
  | 'pensioenfonds'
  | 'depositogarantiestelsel'
  // Poland
  | 'zus'
  | 'nfz'
  | 'kwotaWolna'
  | 'jdg'
  | 'ryczalt'
  | 'liniowy'
  | 'skalaPodatkowa'
  | 'belka'
  | 'ppk'
  | 'ike'
  | 'ikze'
  | 'pit38'
  | 'bfg'
  | 'emerytura'
  | 'obligacjeSkarbowe'
  | 'nbp'
  // Portugal
  | 'irs'
  | 'recibosVerdes'
  | 'irsJovem'
  | 'ias'
  | 'segurancaSocial'
  | 'ppr'
  | 'englobamento'
  | 'regimeSimplificado'
  | 'pprSeguros'
  | 'certificadosAforro'
  | 'categoriaB'
  // Spain
  | 'irpf'
  | 'autonomo'
  | 'cuota'
  | 'reta'
  | 'pias'
  | 'rendimientosCapitalMobiliario'
  | 'traspasos'
  | 'gastosAutonomo'
  | 'comunidadAutonoma'
  | 'seguridadSocial'
  | 'minimoPersonal'
  | 'planDePensiones'
  | 'planDeEmpleo'
  | 'agenciaTributaria'
  | 'reduccion40'
  | 'seguroVidaAhorro'
  | 'letrasDelTesoro'
  // Czech Republic
  | 'osvc'
  | 'pausal'
  | 'taxDeduction'
  | 'employerMatch'
  | 'stateBonus'
  | 'eligibleDeposit'
  | 'casovyTest'
  | 'dip'
  | 'dps'
  | 'zivotniPojisteni'
  | 'stavebniSporeni'
  | 'cssz'
  | 'duchod'
  | 'socialniPojisteni'
  | 'zdravotniPojisteni'
  | 'danovyKredit'
  // Ukraine
  | 'fop'
  | 'esv'
  | 'yedynyiPodatok'
  | 'militaryTax'
  | 'npf'
  | 'nsz'
  | 'ovdp'
  | 'psp'
  | 'pfu'
  | 'nkcpfr'
  | 'derzhavnaPensiya'
  // Croatia
  | 'stylisedSs'
  | 'pausalniPorez'
  | 'croatianPensionPillars'
  | 'hrPrirez'
  | 'osobniOdbitak'
  | 'pausalniObrt'
  | 'hrPillar3'
  | 'hzmo'
  | 'hrCgTwoYear'
  | 'ucits'
  | 'hanfa'
  | 'hrOsiguranjeDepozita'
  // Germany
  | 'est'
  | 'soli'
  | 'gkv'
  | 'pflegeversicherung'
  | 'bav'
  | 'riester'
  | 'ruerup'
  | 'abgeltungsteuer'
  | 'freiberufler'
  | 'rv'
  | 'av'
  | 'grundfreibetrag'
  | 'bbg'
  | 'entgeltumwandlung'
  | 'sonderausgaben'
  | 'grundzulage'
  | 'kinderzulage'
  | 'teilfreistellung'
  | 'sparerpauschbetrag'
  | 'nachgelagerteBesteuerung'
  | 'doppelteVerbeitragung'
  | 'gesetzlicheRente'
  | 'deutscheRentenversicherung'
  | 'einlagensicherung'
  | 'tagesgeld'
  | 'festgeld'
  | 'zulagen'

export interface GlossaryEntry {
  /** External reference; if omitted, the term renders as a tooltip-only span. */
  href?: string
  /** Shown as the link tooltip and for screen-reader context */
  title: string
  /** Default visible label when none is passed */
  label: string
}

export const GLOSSARY: Record<GlossaryTerm, GlossaryEntry> = {
  pit: {
    label: 'PIT',
    title: 'Personal income tax — tax on employment and investment income',
    href: 'https://en.wikipedia.org/wiki/Personal_income_tax',
  },
  fx: {
    label: 'FX',
    title: 'Foreign exchange — currency conversion and exchange-rate moves',
    href: 'https://en.wikipedia.org/wiki/Foreign_exchange_market',
  },
  ar1: {
    label: 'AR(1)',
    title:
      'Autoregressive model of order 1 — each year’s inflation shock partly carries into the next (ρ)',
    href: 'https://en.wikipedia.org/wiki/Autoregressive_model#Example:_An_AR(1)_process',
  },
  glidepath: {
    label: 'glidepath',
    title:
      'Glide path — gradually shifting portfolio mix (e.g. from equities toward bonds) as you age',
    href: 'https://en.wikipedia.org/wiki/Target_date_fund',
  },
  cap: {
    label: 'cap',
    title: 'Cap — legal maximum (contribution, bonus, or deduction) set by tax or product rules',
  },
  monteCarlo: {
    label: 'Monte Carlo',
    title: 'Monte Carlo simulation — many random scenarios to show a range of outcomes',
    href: 'https://en.wikipedia.org/wiki/Monte_Carlo_methods_in_finance',
  },
  sigma: {
    label: 'σ',
    title:
      'Sigma (σ) — standard deviation; how much yearly inflation typically swings around the mean',
    href: 'https://en.wikipedia.org/wiki/Standard_deviation',
  },
  rho: {
    label: 'ρ',
    title:
      'Rho (ρ) — persistence; how strongly last year’s inflation shock affects this year (AR(1))',
    href: 'https://en.wikipedia.org/wiki/Autocorrelation',
  },
  ceterisParibus: {
    label: 'ceteris paribus',
    title: 'Latin: “all else equal” — change one input, hold the rest fixed',
    href: 'https://en.wikipedia.org/wiki/Ceteris_paribus',
  },
  annuity: {
    label: 'annuity-style',
    title:
      'Level payment amortisation — fixed real monthly draw sized so the deterministic projection spends the pot down to zero exactly at life expectancy. Actual returns vary, so in practice (and in Monte Carlo) the pot can run out earlier or leave a balance',
    href: 'https://en.wikipedia.org/wiki/Annuity_(finance_theory)',
  },
  swr: {
    label: 'safe withdrawal rate',
    title:
      'Safe withdrawal rate (the “4% rule”) — the % of the starting pot you draw in year one, then hold constant in real terms; the “safe” rate is the highest that survives a long retirement with high confidence',
    href: 'https://en.wikipedia.org/wiki/Trinity_study',
  },
  nominal: {
    label: 'nominal',
    title:
      'Nominal value — money in then-current units, before adjusting for inflation. Real value strips inflation out. nominal ≈ (1 + real) × (1 + inflation) − 1',
    href: 'https://en.wikipedia.org/wiki/Real_versus_nominal_value_(economics)',
  },
  drawdown: {
    label: 'drawdown',
    title:
      'Drawdown — the retirement phase where you withdraw from an invested portfolio rather than contribute to it; the pot stays invested between draws',
    href: 'https://en.wikipedia.org/wiki/Income_drawdown',
  },
  sequenceOfReturns: {
    label: 'sequence-of-returns',
    title:
      'Sequence-of-returns risk — early-retirement losses hurt more than late ones because you are selling units to fund withdrawals while the portfolio is down, even if the long-run average return is unchanged',
    href: 'https://en.wikipedia.org/wiki/Dollar_cost_averaging#Sequence_of_returns_risk',
  },
  withholdingTax: {
    label: 'withholding tax',
    title:
      'Withholding tax — flat tax deducted at source on certain payments (deposit interest, dividends, pension draws) instead of running through the progressive income-tax schedule',
    href: 'https://en.wikipedia.org/wiki/Withholding_tax',
  },
  amortisation: {
    label: 'amortisation',
    title:
      'Amortisation — schedule of equal periodic payments that pays a balance down to zero by a target date, with interest accruing on the remaining balance each period',
    href: 'https://en.wikipedia.org/wiki/Amortization_calculator',
  },
  pmt: {
    label: 'PMT',
    title:
      'PMT — spreadsheet/finance formula returning the level periodic payment needed to amortise a starting balance to zero given a rate and number of periods',
    href: 'https://en.wikipedia.org/wiki/Equated_monthly_installment',
  },
  replacementRate: {
    label: 'replacement rate',
    title:
      'Replacement rate — retirement income (state pension + drawdown) divided by pre-retirement net salary; 50–80% is a common target depending on living costs',
    href: 'https://en.wikipedia.org/wiki/Retirement#Replacement_rate',
  },
  meansTested: {
    label: 'means-tested',
    title:
      'Means-tested — benefit awarded only if your income or assets fall below a threshold; contrasts with universal benefits paid regardless of wealth',
    href: 'https://en.wikipedia.org/wiki/Means_test',
  },
  valorisation: {
    label: 'valorisation',
    title:
      'Valorisation — periodic statutory uplift of pension benefits or accrued entitlements, typically indexed to inflation or wage growth',
    href: 'https://en.wikipedia.org/wiki/Indexation_(economics)',
  },
  annuityPurchase: {
    label: 'annuity purchase',
    title:
      'Annuity purchase — buying a guaranteed lifetime income from an insurer in exchange for a lump sum; distinct from the "annuity-style" drawdown this app simulates, which is a level draw from your own portfolio with no insurer guarantee',
    href: 'https://en.wikipedia.org/wiki/Life_annuity',
  },
  progressiveBrackets: {
    label: 'progressive brackets',
    title:
      'Progressive income tax — successive slices of income are taxed at higher rates, rather than one flat rate; how most personal income-tax systems work',
    href: 'https://en.wikipedia.org/wiki/Progressive_tax',
  },
  marginalRate: {
    label: 'marginal rate',
    title:
      'Marginal tax rate — the rate on the next unit of income; used to value a deduction (a €100 deduction saves €100 × marginal rate in tax)',
    href: 'https://en.wikipedia.org/wiki/Tax_rate#Marginal',
  },
  timeTest: {
    label: 'time test',
    title:
      'Time test — holding-period rule that exempts long-held investments from capital gains tax (e.g. 2-year securities exemption in HR, 3-year in CZ)',
  },
  volatilityDrag: {
    label: 'volatility drag',
    title:
      'Volatility drag — bumpy returns compound to less than their simple average. A fund averaging μ with year-to-year swings of σ grows over the long run like roughly μ − σ²/2 (the geometric mean): +20% then −20% leaves you down 4%, not flat',
    href: 'https://en.wikipedia.org/wiki/Geometric_mean',
  },
  ter: {
    label: 'TER',
    title:
      'Total Expense Ratio — annual fund and platform fees charged as a percentage of assets; subtracted from gross return in the projection',
    href: 'https://en.wikipedia.org/wiki/Total_expense_ratio',
  },
  cpi: {
    label: 'CPI',
    title:
      'Consumer Price Index — measures inflation in a basket of goods and services; used to index pensions and deflate nominal figures into today’s money',
    href: 'https://en.wikipedia.org/wiki/Consumer_price_index',
  },
  fi: {
    label: 'FI',
    title:
      'Financial Independence — portfolio large enough that withdrawals cover spending; often approximated as 25× annual expenses (the inverse of a 4% withdrawal rate)',
    href: 'https://en.wikipedia.org/wiki/FIRE_movement',
  },
  coastFi: {
    label: 'Coast-FIRE',
    title:
      'Coast-FIRE — stopping new contributions today but letting existing savings compound until they reach a retirement target by a set age',
    href: 'https://en.wikipedia.org/wiki/FIRE_movement',
  },

  // Canada
  cpp: {
    label: 'CPP',
    title: 'Canada Pension Plan — mandatory federal pension contribution on pensionable earnings',
    href: 'https://en.wikipedia.org/wiki/Canada_Pension_Plan',
  },
  ei: {
    label: 'EI',
    title: 'Employment Insurance — federal contribution funding unemployment and parental benefits',
    href: 'https://en.wikipedia.org/wiki/Unemployment_benefits#Canada',
  },

  // USA
  fica: {
    label: 'FICA',
    title: 'Federal Insurance Contributions Act — payroll tax funding Social Security and Medicare',
    href: 'https://en.wikipedia.org/wiki/Federal_Insurance_Contributions_Act',
  },
  caStateTax: {
    label: 'CA state',
    title: 'California state income tax — progressive personal income tax levied by California',
    href: 'https://en.wikipedia.org/wiki/Taxation_in_California#Personal_income_tax',
  },
  k401: {
    label: '401(k)',
    title:
      'US employer-sponsored retirement plan — pre-tax employee contributions reduce current taxable income; growth tax-deferred until withdrawal',
    href: 'https://en.wikipedia.org/wiki/401(k)',
  },
  tradIra: {
    label: 'Traditional IRA',
    title:
      'US Individual Retirement Account — pre-tax contributions (deductible subject to income/coverage rules); withdrawals taxed as ordinary income',
    href: 'https://en.wikipedia.org/wiki/Traditional_IRA',
  },
  rothIra: {
    label: 'Roth IRA',
    title:
      'US Individual Retirement Account — after-tax contributions; qualified withdrawals (incl. growth) are tax-free',
    href: 'https://en.wikipedia.org/wiki/Roth_IRA',
  },
  scheduleC: {
    label: 'Schedule C',
    title:
      'IRS Schedule C — profit-or-loss form filed by US sole proprietors and single-member LLCs',
    href: 'https://www.irs.gov/forms-pubs/about-schedule-c-form-1040',
  },
  seTax: {
    label: 'SE tax',
    title:
      'Self-employment tax — both halves of FICA (12.4% Social Security on 92.35% of net earnings up to the wage base + 2.9% Medicare uncapped) paid by US self-employed workers; half is deductible from federal taxable income',
    href: 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes',
  },
  rmd: {
    label: 'RMD',
    title:
      'Required Minimum Distribution — mandatory annual withdrawal from traditional IRAs and 401(k)s starting at age 73',
    href: 'https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-required-minimum-distributions-rmds',
  },
  fdic: {
    label: 'FDIC',
    title:
      'Federal Deposit Insurance Corporation — insures US bank deposits up to $250 000 per depositor per institution',
    href: 'https://www.fdic.gov/resources/deposit-insurance/',
  },
  ltcg: {
    label: 'LTCG',
    title:
      'Long-term capital gains — tax on assets held more than one year; US federal rates are 0%, 15%, or 20% depending on income',
    href: 'https://www.irs.gov/taxtopics/tc409',
  },
  socialSecurity: {
    label: 'Social Security',
    title:
      'US federal old-age, survivors, and disability insurance — funded via FICA payroll tax; benefits based on earnings history',
    href: 'https://en.wikipedia.org/wiki/Social_Security_(United_States)',
  },
  standardDeduction: {
    label: 'standard deduction',
    title:
      'US standard deduction — flat amount that reduces taxable income before brackets apply (federal and state each have their own)',
    href: 'https://www.irs.gov/help/ita/how-much-is-my-standard-deduction',
  },
  magi: {
    label: 'MAGI',
    title:
      'Modified Adjusted Gross Income — IRS income measure used for Roth IRA eligibility and other phase-outs',
    href: 'https://www.irs.gov/publications/p590a',
  },
  ordinaryIncome: {
    label: 'ordinary income',
    title:
      'Ordinary income — taxed at full marginal rates (like wages), unlike preferential long-term capital-gains rates',
    href: 'https://www.irs.gov/taxtopics/tc409',
  },
  hysa: {
    label: 'HYSA',
    title:
      'High-yield savings account — US bank savings paying a variable rate, often tied to the federal funds rate; interest taxed as ordinary income',
  },
  cd: {
    label: 'CD',
    title:
      'Certificate of Deposit — US fixed-term bank deposit locking a rate for a set period; FDIC-insured; interest taxed as ordinary income',
    href: 'https://www.investor.gov/introduction-investing/investing-basics/investment-products/certificates-deposit-cds',
  },
  treasurySecurities: {
    label: 'Treasury securities',
    title:
      'US Treasury securities — federal government debt (T-Bills, T-Notes, T-Bonds, TIPS); interest exempt from state income tax',
    href: 'https://www.treasurydirect.gov/',
  },
  rrsp: {
    label: 'RRSP',
    title:
      'Registered Retirement Savings Plan — Canadian tax-deferred retirement account; contributions deductible up to 18% of prior-year earned income (capped); withdrawals taxed as ordinary income',
    href: 'https://en.wikipedia.org/wiki/Registered_Retirement_Savings_Plan',
  },
  tfsa: {
    label: 'TFSA',
    title:
      'Tax-Free Savings Account — Canadian after-tax wrapper; contributions not deductible but growth and withdrawals are entirely tax-free',
    href: 'https://en.wikipedia.org/wiki/Tax-Free_Savings_Account',
  },
  cppSelfEmployed: {
    label: 'CPP (both halves)',
    title:
      'Self-employed CPP — Canadian sole proprietors pay both the employee and employer halves (5.95% × 2 = 11.9%) on pensionable earnings; half is deductible from federal taxable income',
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp.html',
  },
  oas: {
    label: 'OAS',
    title:
      'Old Age Security — Canadian universal pension for residents 65+; not contribution-based (unlike CPP)',
    href: 'https://en.wikipedia.org/wiki/Old_Age_Security',
  },
  rrif: {
    label: 'RRIF',
    title:
      'Registered Retirement Income Fund — mandatory conversion vehicle for RRSPs by age 71; minimum withdrawals taxed as income',
    href: 'https://en.wikipedia.org/wiki/Registered_Retirement_Income_Fund',
  },
  pensionAdjustment: {
    label: 'pension adjustment',
    title:
      'Pension adjustment (PA) — reduces your RRSP deduction room when you or your employer contribute to a registered pension plan',
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pension-adjustment.html',
  },
  dcPlan: {
    label: 'DC plan',
    title:
      'Defined-contribution pension plan — employer and employee contributions go into individual accounts; payout depends on investment returns',
    href: 'https://en.wikipedia.org/wiki/Defined_contribution_plan',
  },
  groupRrsp: {
    label: 'group RRSP',
    title:
      'Group RRSP — employer-sponsored RRSP with payroll deductions; may include employer matching contributions',
  },
  cdic: {
    label: 'CDIC',
    title:
      'Canada Deposit Insurance Corporation — protects eligible deposits up to $100 000 per member institution',
    href: 'https://www.cdic.ca/',
  },
  gic: {
    label: 'GIC',
    title:
      'Guaranteed Investment Certificate — fixed-term deposit with a guaranteed rate; interest fully taxable as ordinary income',
    href: 'https://en.wikipedia.org/wiki/Guaranteed_investment_certificate',
  },
  dividendTaxCredit: {
    label: 'dividend tax credit',
    title:
      'Canadian dividend tax credit — reduces tax on eligible Canadian dividends received in a non-registered account',
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12000-taxable-amount-dividends-eligible-other-than-eligible.html',
  },
  capitalGainsInclusion: {
    label: '50% inclusion',
    title:
      'Capital gains inclusion rate — only 50% of a realised capital gain is added to taxable income (proposed increase to 66.67% on gains above $250k)',
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about.html',
  },
  hisa: {
    label: 'HISA',
    title:
      'High-interest savings account — bank savings paying a variable rate, often tied to central-bank policy; interest fully taxable',
  },
  basicPersonalAmount: {
    label: 'basic personal amount',
    title:
      'Basic personal amount (BPA) — tax-free income threshold; modelled here as flat credits against federal and Ontario income tax',
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjusted-basic-personal-amount.html',
  },
  serviceCanada: {
    label: 'Service Canada',
    title: 'Service Canada — federal agency delivering CPP, OAS, and EI benefits',
    href: 'https://www.canada.ca/en/employment-social-development/corporate/portfolio/service-canada.html',
  },

  // UK
  niUk: {
    label: 'NI',
    title: 'National Insurance — UK payroll contributions funding state pension and benefits',
    href: 'https://en.wikipedia.org/wiki/National_Insurance',
  },
  isa: {
    label: 'ISA',
    title:
      'Individual Savings Account — UK tax-free wrapper for investments; £20 000/yr contribution limit',
    href: 'https://www.gov.uk/individual-savings-accounts',
  },
  sipp: {
    label: 'SIPP',
    title:
      'Self-Invested Personal Pension — UK personal pension you control; tax relief at marginal rate; 25% tax-free lump sum at retirement',
    href: 'https://www.gov.uk/personal-pensions-your-rights',
  },
  lisa: {
    label: 'LISA',
    title:
      'Lifetime ISA — UK savings account for under-40s with 25% government bonus on up to £4 000/yr; penalty on non-qualifying withdrawals',
    href: 'https://www.gov.uk/lifetime-isa',
  },
  cgt: {
    label: 'CGT',
    title:
      'Capital Gains Tax — UK tax on realised gains above the annual allowance (£3 000 in 2024/25)',
    href: 'https://www.gov.uk/capital-gains-tax',
  },
  personalAllowance: {
    label: 'personal allowance',
    title:
      'UK personal allowance — £12 570/yr of income exempt from income tax (tapered above £100k)',
    href: 'https://www.gov.uk/income-tax-rates',
  },
  class4Ni: {
    label: 'Class 4 NI',
    title:
      'Class 4 National Insurance — paid by UK self-employed on profits; 6% up to upper limit, 2% above',
    href: 'https://www.gov.uk/self-employed-national-insurance-rates',
  },
  reliefAtSource: {
    label: 'relief at source',
    title:
      'Pension tax relief at source — provider claims basic-rate relief (20%) and adds it to your pension pot; higher-rate relief claimed separately',
    href: 'https://www.gov.uk/tax-on-your-private-pension/1',
  },
  annualAllowance: {
    label: 'annual allowance',
    title:
      'UK pension annual allowance — £60 000/yr cap on tax-relieved pension contributions (tapered for high earners)',
    href: 'https://www.gov.uk/tax-on-your-private-pension/annual-allowance',
  },
  personalSavingsAllowance: {
    label: 'PSA',
    title:
      'Personal Savings Allowance — UK tax-free interest band (£1 000 basic rate, £500 higher rate)',
    href: 'https://www.gov.uk/apply-tax-free-interest-on-savings',
  },
  autoEnrolment: {
    label: 'auto-enrolment',
    title:
      'UK workplace pension auto-enrolment — employers must enrol eligible staff and contribute at least 3% of qualifying earnings',
    href: 'https://www.gov.uk/workplace-pensions',
  },
  dwp: {
    label: 'DWP',
    title: 'Department for Work and Pensions — administers the UK State Pension',
    href: 'https://www.gov.uk/government/organisations/department-for-work-pensions',
  },
  selfAssessment: {
    label: 'Self Assessment',
    title:
      'UK annual tax return for income not fully taxed at source — used to claim higher-rate pension tax relief above the basic rate added automatically at source',
    href: 'https://www.gov.uk/self-assessment-tax-returns',
  },
  statePensionUk: {
    label: 'State Pension',
    title:
      'UK State Pension — flat-rate contributory pension from the government, based on National Insurance record',
    href: 'https://www.gov.uk/state-pension',
  },
  gia: {
    label: 'GIA',
    title:
      'General Investment Account — UK taxable brokerage wrapper with no annual contribution cap or withdrawal age',
    href: 'https://www.gov.uk/capital-gains-tax',
  },
  dividendAllowance: {
    label: 'dividend allowance',
    title:
      'UK dividend allowance — annual amount of dividend income received tax-free (£500 for 2024/25)',
    href: 'https://www.gov.uk/tax-on-dividends',
  },
  pcls: {
    label: 'PCLS',
    title:
      'Pension Commencement Lump Sum — up to 25% of a UK pension pot that can be taken tax-free at retirement',
    href: 'https://www.gov.uk/pension-scheme-benefits',
  },
  netPayArrangement: {
    label: 'net-pay arrangement',
    title:
      'UK net-pay pension relief — employee contributions deducted from gross pay before income tax is calculated',
    href: 'https://www.gov.uk/tax-on-your-private-pension/1',
  },
  nsi: {
    label: 'NS&I',
    title:
      'National Savings and Investments — UK government savings institution (Premium Bonds, savings accounts)',
    href: 'https://www.nsandi.com/',
  },

  // Netherlands
  niNl: {
    label: 'NI',
    title:
      'Volksverzekeringen — Dutch national social insurance bundled into the first IB brackets',
    href: 'https://nl.wikipedia.org/wiki/Volksverzekeringen',
  },
  ib: {
    label: 'IB',
    title: 'Inkomstenbelasting — Dutch personal income tax (bracketed)',
    href: 'https://en.wikipedia.org/wiki/Income_tax_in_the_Netherlands',
  },
  heffingskorting: {
    label: 'heffingskorting',
    title: 'General Dutch tax credit (algemene heffingskorting) reducing tax owed for all earners',
    href: 'https://nl.wikipedia.org/wiki/Heffingskorting',
  },
  arbeidskorting: {
    label: 'arbeidskorting',
    title: 'Dutch labour tax credit — additional tax credit on earned income',
    href: 'https://nl.wikipedia.org/wiki/Arbeidskorting',
  },
  zzp: {
    label: 'ZZP',
    title: 'Zelfstandige zonder personeel — Dutch self-employed without staff',
    href: 'https://nl.wikipedia.org/wiki/Zelfstandige_zonder_personeel',
  },
  zelfstandigenaftrek: {
    label: 'zelfstandigenaftrek',
    title: 'Self-employment income-tax deduction available to qualifying Dutch entrepreneurs',
    href: 'https://nl.wikipedia.org/wiki/Zelfstandigenaftrek',
  },
  mkbWinstvrijstelling: {
    label: 'MKB-winstvrijstelling',
    title:
      'Dutch SME profit exemption — 12.7% of profit is exempt from income tax for entrepreneurs',
    href: 'https://nl.wikipedia.org/wiki/MKB-winstvrijstelling',
  },
  zvw: {
    label: 'Zvw',
    title: 'Zorgverzekeringswet — Dutch health-insurance act contribution paid on income',
    href: 'https://nl.wikipedia.org/wiki/Zorgverzekeringswet',
  },
  aow: {
    label: 'AOW',
    title:
      'Algemene Ouderdomswet — Dutch state old-age pension; funded from general taxation, not individual accounts',
    href: 'https://nl.wikipedia.org/wiki/Algemene_Ouderdomswet',
  },
  box3: {
    label: 'Box 3',
    title:
      'Box 3 — Dutch wealth tax on savings and investments; flat rate applied to an assumed return above the tax-free threshold',
    href: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3',
  },
  jaarruimte: {
    label: 'jaarruimte',
    title:
      'Jaarruimte — annual premium deduction room for lijfrente contributions (~13.3% of income minus AOW franchise)',
    href: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/werk_en_inkomen/lijfrente/',
  },
  lijfrente: {
    label: 'lijfrente',
    title:
      'Lijfrente — Dutch private retirement annuity (3rd pillar); premiums deductible up to jaarruimte',
    href: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/werk_en_inkomen/lijfrente/',
  },
  heffingsvrijVermogen: {
    label: 'heffingsvrij vermogen',
    title: 'Heffingsvrij vermogen — tax-free wealth threshold for Box 3 (~€57 000 single in 2025)',
  },
  fictiefRendement: {
    label: 'fictief rendement',
    title: 'Fictief rendement — assumed return rate applied to Box 3 assets for tax calculation',
  },
  werkelijkRendement: {
    label: 'werkelijk rendement',
    title:
      'Werkelijk rendement — proposed Box 3 reform taxing savings and investments on realised gains instead of the current fictief rendement (assumed-return) model',
  },
  kew: {
    label: 'KEW',
    title:
      'Kapitaalverzekering Eigen Woning — Dutch life-insurance savings product historically used for mortgage repayment',
    href: 'https://nl.wikipedia.org/wiki/Kapitaalverzekering_eigen_woning',
  },
  factorA: {
    label: 'factor A',
    title:
      'Factor A — pension buildup offset subtracted from real jaarruimte when you already accrue workplace pension',
  },
  svb: {
    label: 'SVB',
    title: 'Sociale Verzekeringsbank — Dutch agency that pays AOW pensions',
    href: 'https://www.svb.nl/',
  },
  eenmanszaak: {
    label: 'eenmanszaak',
    title: 'Eenmanszaak — Dutch sole proprietorship; common legal form for ZZP workers',
    href: 'https://nl.wikipedia.org/wiki/Eenmanszaak',
  },
  belastingdienst: {
    label: 'Belastingdienst',
    title: 'Belastingdienst — Dutch Tax and Customs Administration',
    href: 'https://www.belastingdienst.nl/',
  },
  box1: {
    label: 'Box 1',
    title:
      'Box 1 — Dutch income tax on employment, business profits, and pension income (progressive brackets)',
    href: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/box-1',
  },
  aowPremie: {
    label: 'AOW-premie',
    title:
      'AOW-premium — national insurance slice in Dutch bracket 1; pension recipients generally skip this component',
    href: 'https://nl.wikipedia.org/wiki/Algemene_Ouderdomswet',
  },
  pensioenfonds: {
    label: 'pensioenfonds',
    title:
      'Pensioenfonds — Dutch collective workplace pension fund (2nd pillar), often sector-wide or employer-sponsored',
    href: 'https://nl.wikipedia.org/wiki/Pensioenfonds',
  },
  depositogarantiestelsel: {
    label: 'depositogarantiestelsel',
    title:
      'Dutch deposit guarantee scheme — protects bank deposits up to €100 000 per depositor per institution',
    href: 'https://www.dnb.nl/en/about-dnb/our-tasks/deposit-guarantee/',
  },

  // Poland
  zus: {
    label: 'ZUS',
    title:
      'Zakład Ubezpieczeń Społecznych — Polish social-insurance institution (pension/disability/sickness)',
    href: 'https://en.wikipedia.org/wiki/Social_Insurance_Institution_(Poland)',
  },
  nfz: {
    label: 'NFZ',
    title: 'Narodowy Fundusz Zdrowia — Polish national health-insurance contribution',
    href: 'https://en.wikipedia.org/wiki/National_Health_Fund',
  },
  kwotaWolna: {
    label: 'kwota wolna',
    title: 'Polish tax-free allowance — annual income exempt from PIT (currently 30 000 zł/yr)',
    href: 'https://pl.wikipedia.org/wiki/Kwota_wolna_od_podatku',
  },
  jdg: {
    label: 'JDG',
    title:
      'Jednoosobowa działalność gospodarcza — Polish single-person business / sole proprietorship',
    href: 'https://pl.wikipedia.org/wiki/Jednoosobowa_dzia%C5%82alno%C5%9B%C4%87_gospodarcza',
  },
  ryczalt: {
    label: 'ryczałt',
    title:
      'Polish flat-rate lump-sum tax on revenue (ryczałt ewidencjonowany) — alternative to scale tax',
    href: 'https://pl.wikipedia.org/wiki/Rycza%C5%82t_od_przychod%C3%B3w_ewidencjonowanych',
  },
  liniowy: {
    label: 'liniowy',
    title: 'Polish flat 19% PIT on business profit (podatek liniowy) — alternative to the scale',
    href: 'https://pl.wikipedia.org/wiki/Podatek_liniowy',
  },
  skalaPodatkowa: {
    label: 'skala',
    title: 'Polish progressive tax scale — 12% up to 120 000 zł/yr, 32% above (zasady ogólne)',
    href: 'https://pl.wikipedia.org/wiki/Skala_podatkowa',
  },
  belka: {
    label: 'Belka',
    title:
      'Podatek od zysków kapitałowych — Polish 19% flat tax on capital gains, dividends, and interest',
    href: 'https://pl.wikipedia.org/wiki/Podatek_od_zysk%C3%B3w_kapita%C5%82owych',
  },
  ppk: {
    label: 'PPK',
    title:
      'Pracownicze Plany Kapitałowe — Polish workplace capital plan with employer and state top-ups',
    href: 'https://www.mojeppk.pl/',
  },
  ike: {
    label: 'IKE',
    title:
      'Indywidualne Konto Emerytalne — Polish individual retirement account; tax-free withdrawals after age 60 if held 5+ years',
    href: 'https://pl.wikipedia.org/wiki/Indywidualne_konto_emerytalne',
  },
  ikze: {
    label: 'IKZE',
    title:
      'Indywidualne Konto Zabezpieczenia Emerytalnego — Polish pension account with PIT-deductible contributions; 10% flat tax at withdrawal',
    href: 'https://pl.wikipedia.org/wiki/Indywidualne_konto_zabezpieczenia_emerytalnego',
  },
  pit38: {
    label: 'PIT-38',
    title: 'PIT-38 — Polish annual tax return for capital gains and dividends from securities',
    href: 'https://www.podatki.gov.pl/pit/formularze-pit/pit-38/',
  },
  bfg: {
    label: 'BFG',
    title:
      'Bankowy Fundusz Gwarancyjny — Polish deposit guarantee fund covering up to €100 000 per institution',
    href: 'https://www.bfg.pl/',
  },
  emerytura: {
    label: 'emerytura',
    title: 'Emerytura — Polish statutory old-age pension paid by ZUS from the pay-as-you-go system',
    href: 'https://pl.wikipedia.org/wiki/Emerytura',
  },
  obligacjeSkarbowe: {
    label: 'obligacje skarbowe',
    title:
      'Obligacje skarbowe — Polish retail government bonds sold via designated banks (TOS, ROR, COI, EDO, ROS, ROD series)',
    href: 'https://www.obligacjeskarbowe.pl/',
  },
  nbp: {
    label: 'NBP',
    title:
      'Narodowy Bank Polski — Polish central bank; its reference rate anchors deposit and short-bond yields',
    href: 'https://www.nbp.pl/',
  },

  // Portugal
  irs: {
    label: 'IRS',
    title: 'Imposto sobre o Rendimento das Pessoas Singulares — Portuguese personal income tax',
    href: 'https://pt.wikipedia.org/wiki/Imposto_sobre_o_Rendimento_de_Pessoas_Singulares',
  },
  recibosVerdes: {
    label: 'recibos verdes',
    title: 'Portuguese self-employed billing regime — invoices issued by independent workers',
    href: 'https://pt.wikipedia.org/wiki/Recibo_verde',
  },
  irsJovem: {
    label: 'IRS-Jovem',
    title:
      'Portuguese tax relief for workers under 35 in their first 10 years of work — ' +
      'tiered IRS exemption on category A/B labour income, capped at 55× IAS/yr',
    href: 'https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/Folheto_IRS_jovem_2025.pdf',
  },
  ias: {
    label: 'IAS',
    title:
      'Indexante dos Apoios Sociais — Portuguese social-support reference value used as a ' +
      'cap unit (€522.50/mo in 2025; 55× IAS ≈ €28 738/yr)',
    href:
      'https://portal.oa.pt/publicacoes/informacao-juridica/direito-nacional/' +
      '%C3%A1reas-de-referencia/trabalho-solidariedade-e-seguranca-social/indexante-dos-apoios-sociais/',
  },
  segurancaSocial: {
    label: 'Segurança Social',
    title:
      'Portuguese social-security system — funds pensions, unemployment, and family benefits; employee pays 11% on labour income',
    href: 'https://www.seg-social.pt/',
  },
  ppr: {
    label: 'PPR',
    title:
      'Plano Poupança Reforma — Portuguese tax-advantaged retirement savings plan with IRS credit on contributions',
    href: 'https://www.cmvm.pt/',
  },
  englobamento: {
    label: 'englobamento',
    title:
      'Englobamento — Portuguese option to include investment income in the progressive IRS schedule instead of flat 28% rate',
    href: 'https://pt.wikipedia.org/wiki/Englobamento',
  },
  regimeSimplificado: {
    label: 'regime simplificado',
    title:
      'Regime simplificado — Portuguese simplified self-employment tax regime; 75% of revenue treated as taxable income',
  },
  pprSeguros: {
    label: 'PPR-Seguros',
    title:
      'PPR-Seguros — insurance-wrapped Portuguese retirement plan; same IRS credit cap as fund-PPRs, often higher fees',
    href: 'https://www.cmvm.pt/',
  },
  certificadosAforro: {
    label: 'Certificados de Aforro',
    title:
      'Certificados de Aforro — Portuguese state retail savings certificates (série E), Euribor-linked',
    href: 'https://www.igcp.pt/',
  },
  categoriaB: {
    label: 'categoria B',
    title:
      'Categoria B — Portuguese IRS income category for self-employed service income (recibos verdes)',
    href: 'https://pt.wikipedia.org/wiki/Categoria_B',
  },

  // Spain
  irpf: {
    label: 'IRPF',
    title: 'Impuesto sobre la Renta de las Personas Físicas — Spanish personal income tax',
    href: 'https://es.wikipedia.org/wiki/Impuesto_sobre_la_renta_de_las_personas_f%C3%ADsicas_(Espa%C3%B1a)',
  },
  autonomo: {
    label: 'autónomo',
    title: 'Spanish self-employed worker — registered under the RETA social-security regime',
    href: 'https://es.wikipedia.org/wiki/Trabajador_aut%C3%B3nomo_(Espa%C3%B1a)',
  },
  cuota: {
    label: 'cuota',
    title: 'Monthly RETA flat fee paid by Spanish autónomos — banded by declared income',
    href:
      'https://es.wikipedia.org/wiki/Trabajador_aut%C3%B3nomo_(Espa%C3%B1a)' +
      '#Cuota_trabajador_aut%C3%B3nomo_en_Espa%C3%B1a',
  },
  reta: {
    label: 'RETA',
    title:
      'Régimen Especial de Trabajadores Autónomos — Spanish social-security regime for self-employed workers',
    href: 'https://es.wikipedia.org/wiki/R%C3%A9gimen_especial_de_trabajadores_aut%C3%B3nomos',
  },
  pias: {
    label: 'PIAS',
    title:
      'Plan Individual de Ahorro Sistemático — Spanish long-term savings insurance; tax-free if held 5+ years and paid as life annuity',
    href: 'https://es.wikipedia.org/wiki/Plan_individual_de_ahorro_sistem%C3%A1tico',
  },
  rendimientosCapitalMobiliario: {
    label: 'savings income',
    title:
      'Rendimientos del capital mobiliario — Spanish tax on interest, dividends, and capital gains from savings (progressive 19–30% schedule)',
    href: 'https://es.wikipedia.org/wiki/Rendimientos_del_capital_mobiliario',
  },
  traspasos: {
    label: 'traspasos',
    title:
      'Traspaso — Spanish tax-free switch between investment funds within the same manager (no immediate capital-gains event)',
  },
  gastosAutonomo: {
    label: 'gastos de difícil justificación',
    title:
      'Gastos de difícil justificación — 5% expense lump for Spanish autónomos when actual expenses are hard to document',
  },
  comunidadAutonoma: {
    label: 'comunidad autónoma',
    title:
      'Comunidad autónoma — Spanish autonomous region; sets a regional IRPF surcharge on top of state rates',
    href: 'https://es.wikipedia.org/wiki/Comunidad_aut%C3%B3noma',
  },
  seguridadSocial: {
    label: 'Seguridad Social',
    title:
      'Spanish social-security system — funds pensions, unemployment, and healthcare; employee pays ~6.35% on labour income under the general regime',
    href: 'https://www.seg-social.es/',
  },
  minimoPersonal: {
    label: 'mínimo personal',
    title:
      'Mínimo personal / reducción por rendimientos del trabajo — Spanish personal tax allowance (modelled here as €5 550/yr)',
    href: 'https://es.wikipedia.org/wiki/Impuesto_sobre_la_renta_de_las_personas_f%C3%ADsicas_(Espa%C3%B1a)',
  },
  planDePensiones: {
    label: 'plan de pensiones',
    title:
      'Plan de pensiones — Spanish individual tax-deferred pension wrapper; employee contributions deductible up to €1 500/yr',
    href: 'https://sede.agenciatributaria.gob.es/',
  },
  planDeEmpleo: {
    label: 'plan de empleo',
    title:
      'Plan de pensiones de empleo — Spanish employer-sponsored pension plan; employee deductions up to €8 500/yr',
    href: 'https://sede.agenciatributaria.gob.es/',
  },
  agenciaTributaria: {
    label: 'Agencia Tributaria',
    title:
      'Agencia Estatal de Administración Tributaria — Spanish national tax authority (IRPF, pension deductions, withholding)',
    href: 'https://sede.agenciatributaria.gob.es/',
  },
  reduccion40: {
    label: 'reducción del 40%',
    title:
      'Reducción del 40% — Spanish lump-sum pension withdrawal relief: 40% of qualifying pre-2007 contributions is exempt when taken as a single payment',
    href: 'https://www3.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-ayuda-presentacion/irpf-2024/8-cumplimentacion-irpf/8_2-base-liquidable-general-base-ahorro/8_2_2-reducciones-aportaciones-prevision-social/8_2_2_6-aportaciones-anuales-maximas-limite-reduccion.html',
  },
  seguroVidaAhorro: {
    label: 'seguro de vida ahorro',
    title:
      'Seguro de vida ahorro — Spanish savings life-insurance product (unit-linked or guaranteed)',
  },
  letrasDelTesoro: {
    label: 'Letras del Tesoro',
    title:
      'Letras del Tesoro — Spanish short-term government bills (≤ 12 months); Bonos and Obligaciones are longer-dated state debt',
    href: 'https://www.tesoro.es/',
  },

  // Czech Republic
  osvc: {
    label: 'OSVČ',
    title: 'Osoba samostatně výdělečně činná — Czech individual contractor / sole trader',
    href: 'https://cs.wikipedia.org/wiki/Osoba_samostatn%C4%9B_v%C3%BDd%C4%9Ble%C4%8Dn%C4%9B_%C4%8Dinn%C3%A1',
  },
  pausal: {
    label: 'paušál',
    title:
      'Czech flat-rate tax regime for OSVČ — single monthly payment bundling income tax, social and health',
    href: 'https://cs.wikipedia.org/wiki/Da%C5%88_z_p%C5%99%C3%ADjm%C5%AF_ze_samostatn%C3%A9_%C4%8Dinnosti_v_%C4%8Cesku#Pau%C5%A1%C3%A1ln%C3%AD_da%C5%88_(pau%C5%A1%C3%A1ln%C3%AD_re%C5%BEim)',
  },
  taxDeduction: {
    label: 'tax deduction',
    title:
      'Amount subtracted from taxable income — reduces personal income tax on qualifying pension premiums',
    href: 'https://en.wikipedia.org/wiki/Tax_deduction',
  },
  employerMatch: {
    label: 'employer match',
    title:
      'Extra money your employer pays into a pension product when you contribute — often a % of gross salary',
  },
  stateBonus: {
    label: 'state bonus',
    title:
      'Government top-up on qualifying pension or building-savings contributions — subject to legal caps and bands',
  },
  eligibleDeposit: {
    label: 'eligible deposit',
    title:
      'Deposits that count toward a state subsidy cap — excess deposits above the annual limit do not earn extra subsidy',
  },
  casovyTest: {
    label: 'časový test',
    title:
      'Časový test — Czech time test for capital gains; 0% tax if securities held 3+ years (or gains under 100 000 Kč/yr)',
    href: 'https://cs.wikipedia.org/wiki/Da%C5%88_z_p%C5%99%C3%ADjm%C5%AF_fyzick%C3%BDch_osob#P%C5%99%C3%ADjmy_z_prodeje_cenn%C3%BDch_pap%C3%ADr%C5%AF',
  },
  dip: {
    label: 'DIP',
    title:
      'Dlouhodobý investiční produkt — Czech long-term investment product (2024+); tax-deductible contributions up to shared 48 000 Kč/yr cap',
    href: 'https://cs.wikipedia.org/wiki/Dlouhodob%C3%BD_investi%C4%8Dn%C3%AD_produkt',
  },
  dps: {
    label: 'DPS',
    title:
      'Doplňkové penzijní spoření — Czech supplementary pension savings with state bonus and optional employer match',
    href: 'https://cs.wikipedia.org/wiki/Dopl%C5%88kov%C3%A9_penzijn%C3%AD_spo%C5%99en%C3%AD',
  },
  zivotniPojisteni: {
    label: 'životní pojištění',
    title:
      'Životní pojištění — Czech investment life insurance; premiums tax-deductible within shared 48 000 Kč/yr cap',
  },
  stavebniSporeni: {
    label: 'Stavební spoření',
    title:
      'Stavební spoření — Czech building-savings account with 5% state subsidy on eligible deposits',
    href: 'https://cs.wikipedia.org/wiki/Stavebn%C3%AD_spo%C5%99en%C3%AD',
  },
  cssz: {
    label: 'ČSSZ',
    title: 'Česká správa sociálního zabezpečení — Czech social-security administration',
    href: 'https://www.cssz.cz/',
  },
  duchod: {
    label: 'důchod',
    title: 'Czech state old-age pension (důchod) — funded via mandatory social contributions',
    href: 'https://cs.wikipedia.org/wiki/D%C5%AFchod',
  },
  socialniPojisteni: {
    label: 'sociální pojištění',
    title:
      'Sociální pojištění — Czech social insurance (pension, sickness, unemployment); employee pays 7.1% on capped earnings',
    href: 'https://cs.wikipedia.org/wiki/Soci%C3%A1ln%C3%AD_poji%C5%A1t%C4%9Bn%C3%AD',
  },
  zdravotniPojisteni: {
    label: 'zdravotní pojištění',
    title:
      'Zdravotní pojištění — Czech public health insurance; employee pays 4.5% on capped earnings',
    href: 'https://cs.wikipedia.org/wiki/Zdravotn%C3%AD_poji%C5%A1t%C4%9Bn%C3%AD',
  },
  danovyKredit: {
    label: 'daňový kredit',
    title:
      'Daňový kredit / sleva na poplatníka — flat monthly tax credit (2 570 Kč/mo) reducing PIT for employees',
    href: 'https://cs.wikipedia.org/wiki/Da%C5%88ov%C3%BD_kredit',
  },

  // Ukraine
  fop: {
    label: 'ФОП',
    title: 'Фізична особа-підприємець — Ukrainian individual entrepreneur (sole proprietor)',
    href: 'https://uk.wikipedia.org/wiki/%D0%A4%D1%96%D0%B7%D0%B8%D1%87%D0%BD%D0%B0_%D0%BE%D1%81%D0%BE%D0%B1%D0%B0-%D0%BF%D1%96%D0%B4%D0%BF%D1%80%D0%B8%D1%94%D0%BC%D0%B5%D1%86%D1%8C',
  },
  esv: {
    label: 'ЄСВ',
    title:
      'Єдиний соціальний внесок — Ukrainian unified social contribution (paid by employer or ФОП)',
    href: 'https://uk.wikipedia.org/wiki/%D0%84%D0%B4%D0%B8%D0%BD%D0%B8%D0%B9_%D1%81%D0%BE%D1%86%D1%96%D0%B0%D0%BB%D1%8C%D0%BD%D0%B8%D0%B9_%D0%B2%D0%BD%D0%B5%D1%81%D0%BE%D0%BA',
  },
  yedynyiPodatok: {
    label: 'єдиний податок',
    title:
      'Ukrainian unified (single) tax — simplified regime for ФОП, fixed or 5% of revenue depending on group',
    href: 'https://uk.wikipedia.org/wiki/%D0%A1%D0%BF%D1%80%D0%BE%D1%89%D0%B5%D0%BD%D0%B0_%D1%81%D0%B8%D1%81%D1%82%D0%B5%D0%BC%D0%B0_%D0%BE%D0%BF%D0%BE%D0%B4%D0%B0%D1%82%D0%BA%D1%83%D0%B2%D0%B0%D0%BD%D0%BD%D1%8F',
  },
  militaryTax: {
    label: 'військовий збір',
    title:
      'Військовий збір — Ukrainian military tax; 5% on most personal income including wages, interest, and capital gains',
    href: 'https://uk.wikipedia.org/wiki/%D0%92%D1%96%D0%B9%D1%81%D1%8C%D0%BA%D0%BE%D0%B2%D0%B8%D0%B9_%D0%B7%D0%B1%D1%96%D1%80',
  },
  npf: {
    label: 'НПФ',
    title:
      'Недержавний пенсійний фонд — Ukrainian voluntary private pension fund with tax social benefit on contributions',
    href: 'https://uk.wikipedia.org/wiki/%D0%9D%D0%B5%D0%B4%D0%B5%D1%80%D0%B6%D0%B0%D0%B2%D0%BD%D0%B8%D0%B9_%D0%BF%D0%B5%D0%BD%D1%81%D1%96%D0%B9%D0%BD%D0%B8%D0%B9_%D1%84%D0%BE%D0%BD%D0%B4',
  },
  nsz: {
    label: 'НСЖ',
    title:
      'Накопичувальне страхування життя — Ukrainian endowment life insurance with tax social benefit on premiums',
  },
  ovdp: {
    label: 'ОВДП',
    title:
      'Облігації внутрішньої державної позики — Ukrainian domestic government bonds; coupon exempt from PIT, only military tax applies',
  },
  psp: {
    label: 'ПСП',
    title:
      'Податкова соціальна пільга — Ukrainian tax social benefit; refunds 18% PIT on qualifying NPF/НСЖ premiums up to annual cap',
  },
  pfu: {
    label: 'ПФУ',
    title: 'Пенсійний фонд України — Ukrainian state pension fund administrator',
    href: 'https://www.pfu.gov.ua/',
  },
  nkcpfr: {
    label: 'НКЦПФР',
    title:
      'Національна комісія з цінних паперів та фондового ринку — Ukrainian securities regulator supervising private pension funds (НПФ)',
    href: 'https://www.nssmc.gov.ua/',
  },
  derzhavnaPensiya: {
    label: 'державна пенсія',
    title:
      'Державна пенсія — Ukrainian statutory old-age pension administered by the Pension Fund of Ukraine (ПФУ)',
    href: 'https://www.pfu.gov.ua/',
  },

  // Croatia / generic
  stylisedSs: {
    label: 'stylised SS',
    title:
      'Project-specific simplification: a flat monthly social-security stand-in rather than the full statutory rules',
  },
  pausalniPorez: {
    label: 'paušalni porez',
    title:
      'Croatian flat-rate tax regime for small craftspeople (paušalni obrt), capped at €40 000/yr revenue',
  },
  croatianPensionPillars: {
    label: 'pillar I + II',
    title:
      'Croatian pension contributions — pillar I (state, 15%) and mandatory funded pillar II (5%)',
    href: 'https://gov.hr/en/pension-insurance-system/846',
  },
  hrPrirez: {
    label: 'prirez',
    title:
      'Prirez — Croatian municipal income-tax surcharge on personal income; replaced by municipal rates in 2024 reform (model uses Zagreb schedule)',
    href: 'https://hr.wikipedia.org/wiki/Prirez',
  },
  osobniOdbitak: {
    label: 'osobni odbitak',
    title:
      'Osobni odbitak — Croatian personal allowance; €600/mo subtracted from taxable income (2025)',
  },
  pausalniObrt: {
    label: 'paušalni obrt',
    title:
      'Paušalni obrt — Croatian flat-rate craft business regime for self-employed up to €40 000/yr revenue',
  },
  hrPillar3: {
    label: '3rd pillar',
    title:
      'Dobrovoljni mirovinski stup — Croatian voluntary funded pension (3rd pillar) with 15% state bonus on contributions',
    href: 'https://www.hanfa.hr/potrosaci/financijske-usluge/mirovinski-sustav/dobrovoljno-mirovinsko-osiguranje/',
  },
  hzmo: {
    label: 'HZMO',
    title: 'Hrvatski zavod za mirovinsko osiguranje — Croatian pension insurance institute',
    href: 'https://www.mirovinsko.hr/',
  },
  hrCgTwoYear: {
    label: '2-year rule',
    title:
      'Croatian capital-gains holding rule — 0% tax on gains from securities held 2+ years; 12% (+ municipal rate) if sold within 2 years',
  },
  ucits: {
    label: 'UCITS',
    title:
      'Undertakings for Collective Investment in Transferable Securities — EU-regulated mutual funds passported across member states',
    href: 'https://en.wikipedia.org/wiki/Undertakings_for_Collective_Investment_in_Transferable_Securities_Directive_2009',
  },
  hanfa: {
    label: 'HANFA',
    title:
      'Hrvatska agencija za nadzor financijskih usluga — Croatian financial-services regulator (pensions, securities)',
    href: 'https://www.hanfa.hr/',
  },
  hrOsiguranjeDepozita: {
    label: 'osiguranje depozita',
    title:
      'Sustav osiguranja depozita — Croatian EU-mandated deposit guarantee; protects bank deposits up to €100 000 per depositor per institution (supervised by HANFA, funded by DGF)',
    href: 'https://www.hanfa.hr/potrosaci/financijske-usluge/osiguranje-depozita/',
  },

  // Germany
  est: {
    label: 'ESt',
    title: 'Einkommensteuer — German personal income tax (progressive formula, not flat brackets)',
    href: 'https://de.wikipedia.org/wiki/Einkommensteuer_(Deutschland)',
  },
  soli: {
    label: 'Soli',
    title:
      'Solidaritätszuschlag — 5.5% surcharge on the income tax of high earners (mostly abolished for low/middle incomes since 2021)',
    href: 'https://de.wikipedia.org/wiki/Solidarit%C3%A4tszuschlag',
  },
  gkv: {
    label: 'KV',
    title:
      'Gesetzliche Krankenversicherung — German statutory health insurance; employee pays ~8.5% of gross up to the contribution ceiling',
    href: 'https://de.wikipedia.org/wiki/Gesetzliche_Krankenversicherung',
  },
  pflegeversicherung: {
    label: 'PV',
    title:
      'Pflegeversicherung — German long-term-care insurance; ~1.8% employee (parents), ~2.4% (childless), capped at the KV ceiling',
    href: 'https://de.wikipedia.org/wiki/Soziale_Pflegeversicherung',
  },
  bav: {
    label: 'bAV',
    title:
      'Betriebliche Altersvorsorge — German occupational pension (Entgeltumwandlung, Direktversicherung, Pensionskasse) with mandatory employer top-up',
    href: 'https://de.wikipedia.org/wiki/Betriebliche_Altersversorgung',
  },
  riester: {
    label: 'Riester',
    title:
      'Riester-Rente — state-subsidised private pension: €175/yr Grundzulage + €300/yr per child, contributions deductible up to €2 100/yr',
    href: 'https://de.wikipedia.org/wiki/Riester-Rente',
  },
  ruerup: {
    label: 'Rürup',
    title:
      'Basisrente (Rürup) — tax-deductible private annuity aimed at the self-employed; up to ~€29 344/yr deductible in 2025, payouts taxed',
    href: 'https://de.wikipedia.org/wiki/Basisrente',
  },
  abgeltungsteuer: {
    label: 'Abgeltungsteuer',
    title:
      'German flat 25% withholding tax on capital income (+ Soli ≈ 26.375% effective); equity ETFs get a 30% Teilfreistellung',
    href: 'https://de.wikipedia.org/wiki/Abgeltungsteuer_(Deutschland)',
  },
  freiberufler: {
    label: 'Freiberufler',
    title:
      'German liberal-profession self-employed worker — exempt from Gewerbesteuer, no mandatory public pension contribution',
    href: 'https://de.wikipedia.org/wiki/Freier_Beruf_(Deutschland)',
  },
  rv: {
    label: 'RV',
    title:
      'Rentenversicherung — German statutory pension insurance; employee pays ~9.3% of gross up to contribution ceiling',
    href: 'https://de.wikipedia.org/wiki/Gesetzliche_Rentenversicherung',
  },
  av: {
    label: 'AV',
    title:
      'Arbeitslosenversicherung — German unemployment insurance; employee pays ~1.3% of gross up to ceiling',
    href: 'https://de.wikipedia.org/wiki/Arbeitslosenversicherung',
  },
  grundfreibetrag: {
    label: 'Grundfreibetrag',
    title:
      'Grundfreibetrag — German basic tax-free allowance; first ~€12 096/yr of income exempt from ESt (2025)',
    href: 'https://de.wikipedia.org/wiki/Grundfreibetrag',
  },
  bbg: {
    label: 'BBG',
    title:
      'Beitragsbemessungsgrenze — German social-insurance contribution ceiling; caps RV/AV/KV/PV contributions',
    href: 'https://de.wikipedia.org/wiki/Beitragsbemessungsgrenze',
  },
  entgeltumwandlung: {
    label: 'Entgeltumwandlung',
    title:
      'Entgeltumwandlung — salary conversion into occupational pension (bAV); triggers mandatory 15% employer top-up',
    href: 'https://de.wikipedia.org/wiki/Entgeltumwandlung',
  },
  sonderausgaben: {
    label: 'Sonderausgaben',
    title:
      'Sonderausgaben — German special-expenses deduction bucket for Riester, Rürup, and certain insurance premiums',
    href: 'https://de.wikipedia.org/wiki/Sonderausgaben',
  },
  grundzulage: {
    label: 'Grundzulage',
    title: 'Grundzulage — base Riester subsidy of €175/yr for eligible savers',
    href: 'https://de.wikipedia.org/wiki/Riester-Rente#Zulagen',
  },
  kinderzulage: {
    label: 'Kinderzulage',
    title: 'Kinderzulage — Riester child subsidy of €300/yr per eligible child',
    href: 'https://de.wikipedia.org/wiki/Riester-Rente#Zulagen',
  },
  teilfreistellung: {
    label: 'Teilfreistellung',
    title:
      'Teilfreistellung — partial exemption on equity ETF dividends under Abgeltungsteuer (30% exempt)',
    href: 'https://de.wikipedia.org/wiki/Teilfreistellung',
  },
  sparerpauschbetrag: {
    label: 'Sparerpauschbetrag',
    title:
      'Sparerpauschbetrag — German tax-free allowance on capital income (€1 000/yr single, €2 000 joint)',
    href: 'https://de.wikipedia.org/wiki/Sparer-Pauschbetrag',
  },
  nachgelagerteBesteuerung: {
    label: 'nachgelagerte Besteuerung',
    title:
      'Nachgelagerte Besteuerung — deferred taxation; Riester payouts taxed as income in retirement rather than upfront',
  },
  doppelteVerbeitragung: {
    label: 'doppelte Verbeitragung',
    title:
      'German "double contribution" — occupational pension (bAV) payouts are taxed as income and also subject to full statutory health (KV) and long-term-care (PV) contributions, unlike most private savings',
  },
  gesetzlicheRente: {
    label: 'Gesetzliche Rente',
    title:
      'Gesetzliche Rente — German statutory old-age pension benefit from the pay-as-you-go system (1st pillar)',
    href: 'https://de.wikipedia.org/wiki/Gesetzliche_Rentenversicherung',
  },
  deutscheRentenversicherung: {
    label: 'Deutsche Rentenversicherung',
    title:
      'Deutsche Rentenversicherung — German statutory pension insurer administering Gesetzliche Rente',
    href: 'https://www.deutsche-rentenversicherung.de/',
  },
  einlagensicherung: {
    label: 'Einlagensicherung',
    title:
      'German statutory deposit guarantee — protects bank deposits up to €100 000 per customer per institution',
    href: 'https://de.wikipedia.org/wiki/Einlagensicherung',
  },
  tagesgeld: {
    label: 'Tagesgeld',
    title: 'Tagesgeld — German instant-access savings account at a bank',
    href: 'https://de.wikipedia.org/wiki/Tagesgeldkonto',
  },
  festgeld: {
    label: 'Festgeld',
    title: 'Festgeld — German fixed-term bank deposit locking a rate for a set period',
    href: 'https://de.wikipedia.org/wiki/Festgeld',
  },
  zulagen: {
    label: 'Zulagen',
    title:
      'Riester Zulagen — German state subsidies (Grundzulage + Kinderzulage) paid into Riester contracts',
    href: 'https://de.wikipedia.org/wiki/Riester-Rente',
  },
}

/**
 * Inline glossary term for HTML info bodies (`dangerouslySetInnerHTML`).
 * Emits a `<button data-glossary-term>` whose click is handled by the singleton
 * `GlossaryPopoverHost`; the definition and any external link are looked up
 * there from `GLOSSARY[term]`, so only the term key travels in the markup.
 * `type="button"` keeps it from submitting the inputs form it can sit inside.
 */
export function gl(term: GlossaryTerm, text?: string): string {
  const label = text ?? GLOSSARY[term].label
  return (
    `<button type="button" class="glossary-link" data-glossary-term="${term}" ` +
    `aria-haspopup="dialog">${label}</button>`
  )
}
