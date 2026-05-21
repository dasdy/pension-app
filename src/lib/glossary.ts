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
  // Canada
  | 'cpp'
  | 'ei'
  | 'rrsp'
  | 'tfsa'
  | 'cppSelfEmployed'
  // USA
  | 'fica'
  | 'caStateTax'
  | 'k401'
  | 'tradIra'
  | 'rothIra'
  | 'scheduleC'
  | 'seTax'
  // UK
  | 'niUk'
  // Netherlands
  | 'niNl'
  | 'ib'
  | 'heffingskorting'
  | 'arbeidskorting'
  | 'zzp'
  | 'zelfstandigenaftrek'
  | 'mkbWinstvrijstelling'
  | 'zvw'
  // Poland
  | 'zus'
  | 'nfz'
  | 'kwotaWolna'
  | 'jdg'
  | 'ryczalt'
  | 'liniowy'
  | 'skalaPodatkowa'
  // Portugal
  | 'irs'
  | 'recibosVerdes'
  | 'irsJovem'
  | 'ias'
  // Spain
  | 'irpf'
  | 'autonomo'
  | 'cuota'
  // Czech Republic
  | 'osvc'
  | 'pausal'
  | 'taxDeduction'
  | 'employerMatch'
  | 'stateBonus'
  | 'eligibleDeposit'
  // Ukraine
  | 'fop'
  | 'esv'
  | 'yedynyiPodatok'
  // Croatia
  | 'stylisedSs'
  | 'pausalniPorez'
  | 'croatianPensionPillars'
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
      'Level payment amortisation — fixed monthly draw so the pot is spent down by life expectancy',
    href: 'https://en.wikipedia.org/wiki/Annuity_(finance_theory)',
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

  // UK
  niUk: {
    label: 'NI',
    title: 'National Insurance — UK payroll contributions funding state pension and benefits',
    href: 'https://en.wikipedia.org/wiki/National_Insurance',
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
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}

/** Inline glossary link for HTML info bodies (`dangerouslySetInnerHTML`). */
export function gl(term: GlossaryTerm, text?: string): string {
  const entry = GLOSSARY[term]
  const label = text ?? entry.label
  const title = escapeAttr(entry.title)
  if (entry.href) {
    return (
      `<a class="glossary-link" href="${entry.href}" target="_blank" rel="noopener noreferrer" ` +
      `title="${title}">${label}</a>`
    )
  }
  return `<span class="glossary-link" title="${title}">${label}</span>`
}
