/**
 * Glossary term registry. Labels and definitions live in the i18n catalogs
 * (`src/i18n/locales/<lang>/glossary.json`: `<term>.label` / `<term>.title`);
 * this module keeps only the typed term keys and external reference links, so
 * it stays prose-free for the React/i18n-free lib layer and the MC worker.
 * In catalog HTML write `{{gl:term}}`; in JSX use `<GlossaryLink>`.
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
  /** External reference link. A uk catalog may override it with `<term>.href`. */
  href?: string
}

export const GLOSSARY: Record<GlossaryTerm, GlossaryEntry> = {
  pit: { href: 'https://en.wikipedia.org/wiki/Personal_income_tax' },
  fx: { href: 'https://en.wikipedia.org/wiki/Foreign_exchange_market' },
  ar1: { href: 'https://en.wikipedia.org/wiki/Autoregressive_model#Example:_An_AR(1)_process' },
  glidepath: { href: 'https://en.wikipedia.org/wiki/Target_date_fund' },
  cap: {},
  monteCarlo: { href: 'https://en.wikipedia.org/wiki/Monte_Carlo_methods_in_finance' },
  sigma: { href: 'https://en.wikipedia.org/wiki/Standard_deviation' },
  rho: { href: 'https://en.wikipedia.org/wiki/Autocorrelation' },
  ceterisParibus: { href: 'https://en.wikipedia.org/wiki/Ceteris_paribus' },
  annuity: { href: 'https://en.wikipedia.org/wiki/Annuity_(finance_theory)' },
  swr: { href: 'https://en.wikipedia.org/wiki/Trinity_study' },
  nominal: { href: 'https://en.wikipedia.org/wiki/Real_versus_nominal_value_(economics)' },
  drawdown: { href: 'https://en.wikipedia.org/wiki/Income_drawdown' },
  sequenceOfReturns: {
    href: 'https://en.wikipedia.org/wiki/Dollar_cost_averaging#Sequence_of_returns_risk',
  },
  withholdingTax: { href: 'https://en.wikipedia.org/wiki/Withholding_tax' },
  amortisation: { href: 'https://en.wikipedia.org/wiki/Amortization_calculator' },
  pmt: { href: 'https://en.wikipedia.org/wiki/Equated_monthly_installment' },
  replacementRate: { href: 'https://en.wikipedia.org/wiki/Retirement#Replacement_rate' },
  meansTested: { href: 'https://en.wikipedia.org/wiki/Means_test' },
  valorisation: { href: 'https://en.wikipedia.org/wiki/Indexation_(economics)' },
  annuityPurchase: { href: 'https://en.wikipedia.org/wiki/Life_annuity' },
  progressiveBrackets: { href: 'https://en.wikipedia.org/wiki/Progressive_tax' },
  marginalRate: { href: 'https://en.wikipedia.org/wiki/Tax_rate#Marginal' },
  timeTest: {},
  volatilityDrag: { href: 'https://en.wikipedia.org/wiki/Geometric_mean' },
  ter: { href: 'https://en.wikipedia.org/wiki/Total_expense_ratio' },
  cpi: { href: 'https://en.wikipedia.org/wiki/Consumer_price_index' },
  fi: { href: 'https://en.wikipedia.org/wiki/FIRE_movement' },
  coastFi: { href: 'https://en.wikipedia.org/wiki/FIRE_movement' },
  // Canada
  cpp: { href: 'https://en.wikipedia.org/wiki/Canada_Pension_Plan' },
  ei: { href: 'https://en.wikipedia.org/wiki/Unemployment_benefits#Canada' },
  // USA
  fica: { href: 'https://en.wikipedia.org/wiki/Federal_Insurance_Contributions_Act' },
  caStateTax: { href: 'https://en.wikipedia.org/wiki/Taxation_in_California#Personal_income_tax' },
  k401: { href: 'https://en.wikipedia.org/wiki/401(k)' },
  tradIra: { href: 'https://en.wikipedia.org/wiki/Traditional_IRA' },
  rothIra: { href: 'https://en.wikipedia.org/wiki/Roth_IRA' },
  scheduleC: { href: 'https://www.irs.gov/forms-pubs/about-schedule-c-form-1040' },
  seTax: {
    href: 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes',
  },
  rmd: {
    href: 'https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-required-minimum-distributions-rmds',
  },
  fdic: { href: 'https://www.fdic.gov/resources/deposit-insurance/' },
  ltcg: { href: 'https://www.irs.gov/taxtopics/tc409' },
  socialSecurity: { href: 'https://en.wikipedia.org/wiki/Social_Security_(United_States)' },
  standardDeduction: { href: 'https://www.irs.gov/help/ita/how-much-is-my-standard-deduction' },
  magi: { href: 'https://www.irs.gov/publications/p590a' },
  ordinaryIncome: { href: 'https://www.irs.gov/taxtopics/tc409' },
  hysa: {},
  cd: {
    href: 'https://www.investor.gov/introduction-investing/investing-basics/investment-products/certificates-deposit-cds',
  },
  treasurySecurities: { href: 'https://www.treasurydirect.gov/' },
  rrsp: { href: 'https://en.wikipedia.org/wiki/Registered_Retirement_Savings_Plan' },
  tfsa: { href: 'https://en.wikipedia.org/wiki/Tax-Free_Savings_Account' },
  cppSelfEmployed: {
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp.html',
  },
  oas: { href: 'https://en.wikipedia.org/wiki/Old_Age_Security' },
  rrif: { href: 'https://en.wikipedia.org/wiki/Registered_Retirement_Income_Fund' },
  pensionAdjustment: {
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pension-adjustment.html',
  },
  dcPlan: { href: 'https://en.wikipedia.org/wiki/Defined_contribution_plan' },
  groupRrsp: {},
  cdic: { href: 'https://www.cdic.ca/' },
  gic: { href: 'https://en.wikipedia.org/wiki/Guaranteed_investment_certificate' },
  dividendTaxCredit: {
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12000-taxable-amount-dividends-eligible-other-than-eligible.html',
  },
  capitalGainsInclusion: {
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about.html',
  },
  hisa: {},
  basicPersonalAmount: {
    href: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjusted-basic-personal-amount.html',
  },
  serviceCanada: {
    href: 'https://www.canada.ca/en/employment-social-development/corporate/portfolio/service-canada.html',
  },
  // UK
  niUk: { href: 'https://en.wikipedia.org/wiki/National_Insurance' },
  isa: { href: 'https://www.gov.uk/individual-savings-accounts' },
  sipp: { href: 'https://www.gov.uk/personal-pensions-your-rights' },
  lisa: { href: 'https://www.gov.uk/lifetime-isa' },
  cgt: { href: 'https://www.gov.uk/capital-gains-tax' },
  personalAllowance: { href: 'https://www.gov.uk/income-tax-rates' },
  class4Ni: { href: 'https://www.gov.uk/self-employed-national-insurance-rates' },
  reliefAtSource: { href: 'https://www.gov.uk/tax-on-your-private-pension/1' },
  annualAllowance: { href: 'https://www.gov.uk/tax-on-your-private-pension/annual-allowance' },
  personalSavingsAllowance: { href: 'https://www.gov.uk/apply-tax-free-interest-on-savings' },
  autoEnrolment: { href: 'https://www.gov.uk/workplace-pensions' },
  dwp: { href: 'https://www.gov.uk/government/organisations/department-for-work-pensions' },
  selfAssessment: { href: 'https://www.gov.uk/self-assessment-tax-returns' },
  statePensionUk: { href: 'https://www.gov.uk/state-pension' },
  gia: { href: 'https://www.gov.uk/capital-gains-tax' },
  dividendAllowance: { href: 'https://www.gov.uk/tax-on-dividends' },
  pcls: { href: 'https://www.gov.uk/pension-scheme-benefits' },
  netPayArrangement: { href: 'https://www.gov.uk/tax-on-your-private-pension/1' },
  nsi: { href: 'https://www.nsandi.com/' },
  // Netherlands
  niNl: { href: 'https://nl.wikipedia.org/wiki/Volksverzekeringen' },
  ib: { href: 'https://en.wikipedia.org/wiki/Income_tax_in_the_Netherlands' },
  heffingskorting: { href: 'https://nl.wikipedia.org/wiki/Heffingskorting' },
  arbeidskorting: { href: 'https://nl.wikipedia.org/wiki/Arbeidskorting' },
  zzp: { href: 'https://nl.wikipedia.org/wiki/Zelfstandige_zonder_personeel' },
  zelfstandigenaftrek: { href: 'https://nl.wikipedia.org/wiki/Zelfstandigenaftrek' },
  mkbWinstvrijstelling: { href: 'https://nl.wikipedia.org/wiki/MKB-winstvrijstelling' },
  zvw: { href: 'https://nl.wikipedia.org/wiki/Zorgverzekeringswet' },
  aow: { href: 'https://nl.wikipedia.org/wiki/Algemene_Ouderdomswet' },
  box3: { href: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3' },
  jaarruimte: {
    href: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/werk_en_inkomen/lijfrente/',
  },
  lijfrente: {
    href: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/werk_en_inkomen/lijfrente/',
  },
  heffingsvrijVermogen: {},
  fictiefRendement: {},
  werkelijkRendement: {},
  kew: { href: 'https://nl.wikipedia.org/wiki/Kapitaalverzekering_eigen_woning' },
  factorA: {},
  svb: { href: 'https://www.svb.nl/' },
  eenmanszaak: { href: 'https://nl.wikipedia.org/wiki/Eenmanszaak' },
  belastingdienst: { href: 'https://www.belastingdienst.nl/' },
  box1: { href: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/box-1' },
  aowPremie: { href: 'https://nl.wikipedia.org/wiki/Algemene_Ouderdomswet' },
  pensioenfonds: { href: 'https://nl.wikipedia.org/wiki/Pensioenfonds' },
  depositogarantiestelsel: { href: 'https://www.dnb.nl/en/about-dnb/our-tasks/deposit-guarantee/' },
  // Poland
  zus: { href: 'https://en.wikipedia.org/wiki/Social_Insurance_Institution_(Poland)' },
  nfz: { href: 'https://en.wikipedia.org/wiki/National_Health_Fund' },
  kwotaWolna: { href: 'https://pl.wikipedia.org/wiki/Kwota_wolna_od_podatku' },
  jdg: {
    href: 'https://pl.wikipedia.org/wiki/Jednoosobowa_dzia%C5%82alno%C5%9B%C4%87_gospodarcza',
  },
  ryczalt: {
    href: 'https://pl.wikipedia.org/wiki/Rycza%C5%82t_od_przychod%C3%B3w_ewidencjonowanych',
  },
  liniowy: { href: 'https://pl.wikipedia.org/wiki/Podatek_liniowy' },
  skalaPodatkowa: { href: 'https://pl.wikipedia.org/wiki/Skala_podatkowa' },
  belka: { href: 'https://pl.wikipedia.org/wiki/Podatek_od_zysk%C3%B3w_kapita%C5%82owych' },
  ppk: { href: 'https://www.mojeppk.pl/' },
  ike: { href: 'https://pl.wikipedia.org/wiki/Indywidualne_konto_emerytalne' },
  ikze: { href: 'https://pl.wikipedia.org/wiki/Indywidualne_konto_zabezpieczenia_emerytalnego' },
  pit38: { href: 'https://www.podatki.gov.pl/pit/formularze-pit/pit-38/' },
  bfg: { href: 'https://www.bfg.pl/' },
  emerytura: { href: 'https://pl.wikipedia.org/wiki/Emerytura' },
  obligacjeSkarbowe: { href: 'https://www.obligacjeskarbowe.pl/' },
  nbp: { href: 'https://www.nbp.pl/' },
  // Portugal
  irs: { href: 'https://pt.wikipedia.org/wiki/Imposto_sobre_o_Rendimento_de_Pessoas_Singulares' },
  recibosVerdes: { href: 'https://pt.wikipedia.org/wiki/Recibo_verde' },
  irsJovem: {
    href: 'https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/Folheto_IRS_jovem_2025.pdf',
  },
  ias: {
    href: 'https://portal.oa.pt/publicacoes/informacao-juridica/direito-nacional/%C3%A1reas-de-referencia/trabalho-solidariedade-e-seguranca-social/indexante-dos-apoios-sociais/',
  },
  segurancaSocial: { href: 'https://www.seg-social.pt/' },
  ppr: { href: 'https://www.cmvm.pt/' },
  englobamento: { href: 'https://pt.wikipedia.org/wiki/Englobamento' },
  regimeSimplificado: {},
  pprSeguros: { href: 'https://www.cmvm.pt/' },
  certificadosAforro: { href: 'https://www.igcp.pt/' },
  categoriaB: { href: 'https://pt.wikipedia.org/wiki/Categoria_B' },
  // Spain
  irpf: {
    href: 'https://es.wikipedia.org/wiki/Impuesto_sobre_la_renta_de_las_personas_f%C3%ADsicas_(Espa%C3%B1a)',
  },
  autonomo: { href: 'https://es.wikipedia.org/wiki/Trabajador_aut%C3%B3nomo_(Espa%C3%B1a)' },
  cuota: {
    href: 'https://es.wikipedia.org/wiki/Trabajador_aut%C3%B3nomo_(Espa%C3%B1a)#Cuota_trabajador_aut%C3%B3nomo_en_Espa%C3%B1a',
  },
  reta: {
    href: 'https://es.wikipedia.org/wiki/R%C3%A9gimen_especial_de_trabajadores_aut%C3%B3nomos',
  },
  pias: { href: 'https://es.wikipedia.org/wiki/Plan_individual_de_ahorro_sistem%C3%A1tico' },
  rendimientosCapitalMobiliario: {
    href: 'https://es.wikipedia.org/wiki/Rendimientos_del_capital_mobiliario',
  },
  traspasos: {},
  gastosAutonomo: {},
  comunidadAutonoma: { href: 'https://es.wikipedia.org/wiki/Comunidad_aut%C3%B3noma' },
  seguridadSocial: { href: 'https://www.seg-social.es/' },
  minimoPersonal: {
    href: 'https://es.wikipedia.org/wiki/Impuesto_sobre_la_renta_de_las_personas_f%C3%ADsicas_(Espa%C3%B1a)',
  },
  planDePensiones: { href: 'https://sede.agenciatributaria.gob.es/' },
  planDeEmpleo: { href: 'https://sede.agenciatributaria.gob.es/' },
  agenciaTributaria: { href: 'https://sede.agenciatributaria.gob.es/' },
  reduccion40: {
    href: 'https://www3.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-ayuda-presentacion/irpf-2024/8-cumplimentacion-irpf/8_2-base-liquidable-general-base-ahorro/8_2_2-reducciones-aportaciones-prevision-social/8_2_2_6-aportaciones-anuales-maximas-limite-reduccion.html',
  },
  seguroVidaAhorro: {},
  letrasDelTesoro: { href: 'https://www.tesoro.es/' },
  // Czech Republic
  osvc: {
    href: 'https://cs.wikipedia.org/wiki/Osoba_samostatn%C4%9B_v%C3%BDd%C4%9Ble%C4%8Dn%C4%9B_%C4%8Dinn%C3%A1',
  },
  pausal: {
    href: 'https://cs.wikipedia.org/wiki/Da%C5%88_z_p%C5%99%C3%ADjm%C5%AF_ze_samostatn%C3%A9_%C4%8Dinnosti_v_%C4%8Cesku#Pau%C5%A1%C3%A1ln%C3%AD_da%C5%88_(pau%C5%A1%C3%A1ln%C3%AD_re%C5%BEim)',
  },
  taxDeduction: { href: 'https://en.wikipedia.org/wiki/Tax_deduction' },
  employerMatch: {},
  stateBonus: {},
  eligibleDeposit: {},
  casovyTest: {
    href: 'https://cs.wikipedia.org/wiki/Da%C5%88_z_p%C5%99%C3%ADjm%C5%AF_fyzick%C3%BDch_osob#P%C5%99%C3%ADjmy_z_prodeje_cenn%C3%BDch_pap%C3%ADr%C5%AF',
  },
  dip: { href: 'https://cs.wikipedia.org/wiki/Dlouhodob%C3%BD_investi%C4%8Dn%C3%AD_produkt' },
  dps: {
    href: 'https://cs.wikipedia.org/wiki/Dopl%C5%88kov%C3%A9_penzijn%C3%AD_spo%C5%99en%C3%AD',
  },
  zivotniPojisteni: {},
  stavebniSporeni: { href: 'https://cs.wikipedia.org/wiki/Stavebn%C3%AD_spo%C5%99en%C3%AD' },
  cssz: { href: 'https://www.cssz.cz/' },
  duchod: { href: 'https://cs.wikipedia.org/wiki/D%C5%AFchod' },
  socialniPojisteni: {
    href: 'https://cs.wikipedia.org/wiki/Soci%C3%A1ln%C3%AD_poji%C5%A1t%C4%9Bn%C3%AD',
  },
  zdravotniPojisteni: {
    href: 'https://cs.wikipedia.org/wiki/Zdravotn%C3%AD_poji%C5%A1t%C4%9Bn%C3%AD',
  },
  danovyKredit: { href: 'https://cs.wikipedia.org/wiki/Da%C5%88ov%C3%BD_kredit' },
  // Ukraine
  fop: {
    href: 'https://uk.wikipedia.org/wiki/%D0%A4%D1%96%D0%B7%D0%B8%D1%87%D0%BD%D0%B0_%D0%BE%D1%81%D0%BE%D0%B1%D0%B0-%D0%BF%D1%96%D0%B4%D0%BF%D1%80%D0%B8%D1%94%D0%BC%D0%B5%D1%86%D1%8C',
  },
  esv: {
    href: 'https://uk.wikipedia.org/wiki/%D0%84%D0%B4%D0%B8%D0%BD%D0%B8%D0%B9_%D1%81%D0%BE%D1%86%D1%96%D0%B0%D0%BB%D1%8C%D0%BD%D0%B8%D0%B9_%D0%B2%D0%BD%D0%B5%D1%81%D0%BE%D0%BA',
  },
  yedynyiPodatok: {
    href: 'https://uk.wikipedia.org/wiki/%D0%A1%D0%BF%D1%80%D0%BE%D1%89%D0%B5%D0%BD%D0%B0_%D1%81%D0%B8%D1%81%D1%82%D0%B5%D0%BC%D0%B0_%D0%BE%D0%BF%D0%BE%D0%B4%D0%B0%D1%82%D0%BA%D1%83%D0%B2%D0%B0%D0%BD%D0%BD%D1%8F',
  },
  militaryTax: {
    href: 'https://uk.wikipedia.org/wiki/%D0%92%D1%96%D0%B9%D1%81%D1%8C%D0%BA%D0%BE%D0%B2%D0%B8%D0%B9_%D0%B7%D0%B1%D1%96%D1%80',
  },
  npf: {
    href: 'https://uk.wikipedia.org/wiki/%D0%9D%D0%B5%D0%B4%D0%B5%D1%80%D0%B6%D0%B0%D0%B2%D0%BD%D0%B8%D0%B9_%D0%BF%D0%B5%D0%BD%D1%81%D1%96%D0%B9%D0%BD%D0%B8%D0%B9_%D1%84%D0%BE%D0%BD%D0%B4',
  },
  nsz: {},
  ovdp: {},
  psp: {},
  pfu: { href: 'https://www.pfu.gov.ua/' },
  nkcpfr: { href: 'https://www.nssmc.gov.ua/' },
  derzhavnaPensiya: { href: 'https://www.pfu.gov.ua/' },
  // Croatia / generic
  stylisedSs: {},
  pausalniPorez: {},
  croatianPensionPillars: { href: 'https://gov.hr/en/pension-insurance-system/846' },
  hrPrirez: { href: 'https://hr.wikipedia.org/wiki/Prirez' },
  osobniOdbitak: {},
  pausalniObrt: {},
  hrPillar3: {
    href: 'https://www.hanfa.hr/potrosaci/financijske-usluge/mirovinski-sustav/dobrovoljno-mirovinsko-osiguranje/',
  },
  hzmo: { href: 'https://www.mirovinsko.hr/' },
  hrCgTwoYear: {},
  ucits: {
    href: 'https://en.wikipedia.org/wiki/Undertakings_for_Collective_Investment_in_Transferable_Securities_Directive_2009',
  },
  hanfa: { href: 'https://www.hanfa.hr/' },
  hrOsiguranjeDepozita: {
    href: 'https://www.hanfa.hr/potrosaci/financijske-usluge/osiguranje-depozita/',
  },
  // Germany
  est: { href: 'https://de.wikipedia.org/wiki/Einkommensteuer_(Deutschland)' },
  soli: { href: 'https://de.wikipedia.org/wiki/Solidarit%C3%A4tszuschlag' },
  gkv: { href: 'https://de.wikipedia.org/wiki/Gesetzliche_Krankenversicherung' },
  pflegeversicherung: { href: 'https://de.wikipedia.org/wiki/Soziale_Pflegeversicherung' },
  bav: { href: 'https://de.wikipedia.org/wiki/Betriebliche_Altersversorgung' },
  riester: { href: 'https://de.wikipedia.org/wiki/Riester-Rente' },
  ruerup: { href: 'https://de.wikipedia.org/wiki/Basisrente' },
  abgeltungsteuer: { href: 'https://de.wikipedia.org/wiki/Abgeltungsteuer_(Deutschland)' },
  freiberufler: { href: 'https://de.wikipedia.org/wiki/Freier_Beruf_(Deutschland)' },
  rv: { href: 'https://de.wikipedia.org/wiki/Gesetzliche_Rentenversicherung' },
  av: { href: 'https://de.wikipedia.org/wiki/Arbeitslosenversicherung' },
  grundfreibetrag: { href: 'https://de.wikipedia.org/wiki/Grundfreibetrag' },
  bbg: { href: 'https://de.wikipedia.org/wiki/Beitragsbemessungsgrenze' },
  entgeltumwandlung: { href: 'https://de.wikipedia.org/wiki/Entgeltumwandlung' },
  sonderausgaben: { href: 'https://de.wikipedia.org/wiki/Sonderausgaben' },
  grundzulage: { href: 'https://de.wikipedia.org/wiki/Riester-Rente#Zulagen' },
  kinderzulage: { href: 'https://de.wikipedia.org/wiki/Riester-Rente#Zulagen' },
  teilfreistellung: { href: 'https://de.wikipedia.org/wiki/Teilfreistellung' },
  sparerpauschbetrag: { href: 'https://de.wikipedia.org/wiki/Sparer-Pauschbetrag' },
  nachgelagerteBesteuerung: {},
  doppelteVerbeitragung: {},
  gesetzlicheRente: { href: 'https://de.wikipedia.org/wiki/Gesetzliche_Rentenversicherung' },
  deutscheRentenversicherung: { href: 'https://www.deutsche-rentenversicherung.de/' },
  einlagensicherung: { href: 'https://de.wikipedia.org/wiki/Einlagensicherung' },
  tagesgeld: { href: 'https://de.wikipedia.org/wiki/Tagesgeldkonto' },
  festgeld: { href: 'https://de.wikipedia.org/wiki/Festgeld' },
  zulagen: { href: 'https://de.wikipedia.org/wiki/Riester-Rente' },
}

/**
 * Glossary placeholder for HTML strings still built in lib modules. Emits
 * `{{gl:term}}` / `{{gl:term|text}}`, which `<GlossaryHtml>` and popover bodies
 * expand (via `expandGlossary` in `src/i18n/glossaryHtml.ts`) into a term button
 * with the translated label. Transitional: deleted once no module-level caller
 * remains (catalog strings write the placeholder directly).
 */
export function gl(term: GlossaryTerm, text?: string): string {
  return text === undefined ? `{{gl:${term}}}` : `{{gl:${term}|${text}}}`
}
