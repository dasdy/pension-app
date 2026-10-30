/**
 * Recommended data sources for the FAQ tab.
 *
 * Kept out of `CountryProfile` so per-country profile files stay focused on
 * numeric/math defaults. Links are presentation-only — used by FaqView to show
 * users where the bundled defaults came from and where to look for fresher
 * figures (inflation, life expectancy, retirement age, average salary, average
 * pension, tax rates).
 *
 * Institution/publication `label`s are proper names and stay here untranslated;
 * category titles and source notes are keys into the `faq` catalog
 * (`faq:sources.categories.*`, `faq:sources.<countryId|general>.*`).
 */

export interface DataSourceLink {
  /** Anchor text, e.g. "ČSÚ — Average gross wage". */
  label: string
  /** Absolute URL. Opened in a new tab. */
  url: string
  /** Catalog key of the short muted clarifier shown beneath the link (glossary-HTML, `{{gl:term}}`). */
  noteKey?: string
}

export interface DataSourceCategory {
  /**
   * Catalog key of the section title. Use the canonical `faq:sources.categories.*`
   * keys so categories line up visually across countries: demographicsRetirementAge,
   * inflation, incomeStatePension, taxPayroll, pensionProducts (only where
   * regulator pages add real value).
   */
  titleKey: string
  sources: DataSourceLink[]
}

/** Cross-country references — shown for every country below its own list. */
export const GENERAL_DATA_SOURCES: DataSourceCategory[] = [
  {
    titleKey: 'faq:sources.categories.pensionsRetirementSystems',
    sources: [
      {
        label: 'OECD — Pensions at a Glance',
        url: 'https://www.oecd.org/pensions/oecd-pensions-at-a-glance-19991363.htm',
        noteKey: 'faq:sources.general.oecdPensionsAtAGlance',
      },
      {
        label: 'ILO — World Social Protection Report',
        url: 'https://www.ilo.org/publications/world-social-protection-report-2020-22-social-protection-crossroads-pursuit',
        noteKey: 'faq:sources.general.iloWorldSocialProtectionReport',
      },
    ],
  },
  {
    titleKey: 'faq:sources.categories.inflationMacro',
    sources: [
      {
        label: 'World Bank — Inflation, consumer prices (annual %)',
        url: 'https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG',
        noteKey: 'faq:sources.general.worldBankInflationConsumerPricesAnnual',
      },
      {
        label: 'IMF — World Economic Outlook',
        url: 'https://www.imf.org/en/Publications/WEO',
        noteKey: 'faq:sources.general.imfWorldEconomicOutlook',
      },
    ],
  },
  {
    titleKey: 'faq:sources.categories.demographicsLifeExpectancy',
    sources: [
      {
        label: 'WHO — Global Health Observatory life tables',
        url: 'https://www.who.int/data/gho/data/themes/mortality-and-global-health-estimates',
        noteKey: 'faq:sources.general.whoGlobalHealthObservatoryLifeTables',
      },
      {
        label: 'World Bank — Life expectancy at birth',
        url: 'https://data.worldbank.org/indicator/SP.DYN.LE00.IN',
      },
    ],
  },
  {
    titleKey: 'faq:sources.categories.taxPolicy',
    sources: [
      {
        label: 'OECD — Tax Database',
        url: 'https://www.oecd.org/tax/tax-policy/tax-database/',
        noteKey: 'faq:sources.general.oecdTaxDatabase',
      },
    ],
  },
  {
    titleKey: 'faq:sources.categories.assetClassReturnsVolatility',
    sources: [
      {
        label:
          'Damodaran (NYU Stern) — Historical Returns: Stocks, T.Bonds & T.Bills (1928–present)',
        url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html',
        noteKey: 'faq:sources.general.damodaranNyuSternHistoricalReturnsStocks',
      },
    ],
  },
  {
    titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
    sources: [
      {
        label: 'Numbeo — Cost of Living',
        url: 'https://www.numbeo.com/cost-of-living/',
        noteKey: 'faq:sources.general.numbeoCostOfLiving',
      },
      {
        label: 'Eurostat — Household budget surveys',
        url: 'https://ec.europa.eu/eurostat/web/household-budget-surveys',
        noteKey: 'faq:sources.general.eurostatHouseholdBudgetSurveys',
      },
    ],
  },
]

/** Per-country sources keyed by `CountryProfile.id`. */
export const DATA_SOURCES_BY_COUNTRY: Record<string, DataSourceCategory[]> = {
  cz: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'ČSÚ — Life expectancy and mortality tables',
          url: 'https://csu.gov.cz/produkty/life-tables',
          noteKey: 'faq:sources.cz.csuLifeExpectancyAndMortalityTables',
        },
        {
          label: 'MPSV — Statutory retirement age',
          url: 'https://mpsv.gov.cz/duchodove-pojisteni',
          noteKey: 'faq:sources.cz.mpsvStatutoryRetirementAge',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'ČSÚ — Consumer price indices (CPI)',
          url: 'https://csu.gov.cz/inflation_rate',
          noteKey: 'faq:sources.cz.csuConsumerPriceIndicesCpi',
        },
        {
          label: 'ČNB — Monetary policy & inflation forecast',
          url: 'https://www.cnb.cz/en/monetary-policy/forecast/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'ČSÚ — Average gross monthly wage',
          url: 'https://csu.gov.cz/employees-and-wages',
          noteKey: 'faq:sources.cz.csuAverageGrossMonthlyWage',
        },
        {
          label: 'ČSSZ — Pension statistics',
          url: 'https://www.cssz.cz/web/cz/statistiky',
          noteKey: 'faq:sources.cz.csszPensionStatistics',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'Finanční správa',
          url: 'https://financnisprava.gov.cz/',
          noteKey: 'faq:sources.cz.financniSprava',
        },
        {
          label: 'MFČR — Ministry of Finance',
          url: 'https://www.mfcr.cz/',
          noteKey: 'faq:sources.cz.mfcrMinistryOfFinance',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'ČSÚ — Rodinné účty (household budget survey)',
          url: 'https://csu.gov.cz/prijmy-vydaje-a-zivotni-podminky-domacnosti',
          noteKey: 'faq:sources.cz.csuRodinneUctyHouseholdBudgetSurvey',
        },
        {
          label: 'MPSV — Životní a existenční minimum',
          url: 'https://mpsv.gov.cz/zivotni-a-existencni-minimum',
          noteKey: 'faq:sources.cz.mpsvZivotniAExistencniMinimum',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.pensionProducts',
      sources: [
        {
          label: 'APS ČR — Association of Pension Companies',
          url: 'https://www.apsCR.cz/',
          noteKey: 'faq:sources.cz.apsCrAssociationOfPensionCompanies',
        },
      ],
    },
  ],

  ua: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'Держстат — Demographic statistics',
          url: 'https://www.ukrstat.gov.ua/',
          noteKey: 'faq:sources.ua.demographicStatistics',
        },
        {
          label: 'Пенсійний фонд України — Retirement age rules',
          url: 'https://www.pfu.gov.ua/',
          noteKey: 'faq:sources.ua.retirementAgeRules',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'Держстат — Consumer price index',
          url: 'https://www.ukrstat.gov.ua/',
          noteKey: 'faq:sources.ua.consumerPriceIndex',
        },
        {
          label: 'НБУ — Inflation report',
          url: 'https://bank.gov.ua/en/monetary/report',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'Держстат — Average wages',
          url: 'https://www.ukrstat.gov.ua/',
          noteKey: 'faq:sources.ua.averageWages',
        },
        {
          label: 'Пенсійний фонд України — Pension payments',
          url: 'https://www.pfu.gov.ua/',
          noteKey: 'faq:sources.ua.pensionPayments',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'Державна податкова служба (ДПС)',
          url: 'https://tax.gov.ua/',
          noteKey: 'faq:sources.ua.tax',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'Держстат — Витрати і ресурси домогосподарств',
          url: 'https://www.ukrstat.gov.ua/',
          noteKey: 'faq:sources.ua.ukrstat',
        },
      ],
    },
  ],

  uk: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'ONS — National life tables',
          url: 'https://www.ons.gov.uk/peoplepopulationandcommunity/birthsdeathsandmarriages/lifeexpectancies',
        },
        {
          label: 'GOV.UK — State Pension age',
          url: 'https://www.gov.uk/state-pension-age',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'ONS — Consumer price inflation (CPI / CPIH)',
          url: 'https://www.ons.gov.uk/economy/inflationandpriceindices',
        },
        {
          label: 'Bank of England — Inflation reports',
          url: 'https://www.bankofengland.co.uk/monetary-policy-report/monetary-policy-report',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'ONS — Annual Survey of Hours and Earnings (ASHE)',
          url: 'https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/earningsandworkinghours',
        },
        {
          label: 'GOV.UK — The new State Pension rate',
          url: 'https://www.gov.uk/new-state-pension/what-youll-get',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'HMRC — Income Tax rates and allowances',
          url: 'https://www.gov.uk/income-tax-rates',
        },
        {
          label: 'GOV.UK — National Insurance contributions',
          url: 'https://www.gov.uk/national-insurance',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'PLSA — Retirement Living Standards',
          url: 'https://www.retirementlivingstandards.org.uk/',
          noteKey: 'faq:sources.uk.plsaRetirementLivingStandards',
        },
        {
          label: 'ONS — Family spending in the UK',
          url: 'https://www.ons.gov.uk/peoplepopulationandcommunity/personalandhouseholdfinances/expenditure/bulletins/familyspendingintheuk/latest',
          noteKey: 'faq:sources.uk.onsFamilySpendingInTheUk',
        },
      ],
    },
  ],

  us: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'SSA — Period life tables',
          url: 'https://www.ssa.gov/oact/STATS/table4c6.html',
        },
        {
          label: 'SSA — Full retirement age',
          url: 'https://www.ssa.gov/benefits/retirement/planner/ageincrease.html',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'BLS — Consumer Price Index (CPI-U)',
          url: 'https://www.bls.gov/cpi/',
        },
        {
          label: 'Federal Reserve — Economic projections',
          url: 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'BLS — Employment, hours and earnings',
          url: 'https://www.bls.gov/ces/',
        },
        {
          label: 'SSA — Average benefit statistics',
          url: 'https://www.ssa.gov/policy/docs/quickfacts/stat_snapshot/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'IRS — Federal income tax brackets',
          url: 'https://www.irs.gov/filing/federal-income-tax-rates-and-brackets',
        },
        {
          label: 'SSA — Contribution and benefit base',
          url: 'https://www.ssa.gov/oact/cola/cbb.html',
          noteKey: 'faq:sources.us.ssaContributionAndBenefitBase',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'BLS — Consumer Expenditure Survey',
          url: 'https://www.bls.gov/cex/',
          noteKey: 'faq:sources.us.blsConsumerExpenditureSurvey',
        },
        {
          label: 'EPI — Family Budget Calculator',
          url: 'https://www.epi.org/resources/budget/',
          noteKey: 'faq:sources.us.epiFamilyBudgetCalculator',
        },
      ],
    },
  ],

  ca: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'Statistics Canada — Life tables',
          url: 'https://www150.statcan.gc.ca/n1/pub/84-537-x/84-537-x2021001-eng.htm',
        },
        {
          label: 'Service Canada — CPP & OAS eligibility',
          url: 'https://www.canada.ca/en/services/benefits/publicpensions.html',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'Statistics Canada — Consumer Price Index',
          url: 'https://www.statcan.gc.ca/en/subjects-start/prices_and_price_indexes/consumer_price_indexes',
        },
        {
          label: 'Bank of Canada — Inflation',
          url: 'https://www.bankofcanada.ca/rates/price-indexes/cpi/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'Statistics Canada — Average weekly earnings',
          url: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1410020401',
        },
        {
          label: 'Service Canada — CPP / OAS amounts',
          url: 'https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-benefit/amount.html',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'CRA — Federal tax rates',
          url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/canadian-income-tax-rates-individuals-current-previous-years.html',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'Statistics Canada — Household spending',
          url: 'https://www150.statcan.gc.ca/n1/en/subjects/income_pensions_and_wealth/household_spending',
          noteKey: 'faq:sources.ca.statisticsCanadaHouseholdSpending',
        },
        {
          label: 'ESDC — Market Basket Measure',
          url: 'https://www.canada.ca/en/employment-social-development/programs/poverty-reduction.html',
          noteKey: 'faq:sources.ca.esdcMarketBasketMeasure',
        },
      ],
    },
  ],

  de: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'Destatis — Life expectancy (Sterbetafeln)',
          url: 'https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Sterbefaelle-Lebenserwartung/_inhalt.html',
        },
        {
          label: 'Deutsche Rentenversicherung — Regelaltersgrenze',
          url: 'https://www.deutsche-rentenversicherung.de/DRV/DE/Rente/Allgemeine-Informationen/Renteneintrittsalter/renteneintrittsalter.html',
          noteKey: 'faq:sources.de.deutscheRentenversicherungRegelaltersgrenze',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'Destatis — Verbraucherpreisindex (CPI)',
          url: 'https://www.destatis.de/DE/Themen/Wirtschaft/Preise/Verbraucherpreisindex/_inhalt.html',
        },
        {
          label: 'Bundesbank — Inflation outlook',
          url: 'https://www.bundesbank.de/en/tasks/monetary-policy/how-is-inflation-measured--730140',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'Destatis — Verdienste (average gross earnings)',
          url: 'https://www.destatis.de/DE/Themen/Arbeit/Verdienste/_inhalt.html',
        },
        {
          label: 'Deutsche Rentenversicherung — Rentenbestand & -höhe',
          url: 'https://www.deutsche-rentenversicherung.de/DRV/DE/Experten/Zahlen-und-Fakten/Statistiken-und-Berichte/statistiken-und-berichte_node.html',
          noteKey: 'faq:sources.de.deutscheRentenversicherungRentenbestandHohe',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'BMF — Einkommensteuertarif',
          url: 'https://www.bmf-steuerrechner.de/',
          noteKey: 'faq:sources.de.bmfEinkommensteuertarif',
        },
        {
          label: 'GKV-Spitzenverband — Beitragssätze und Beitragsbemessungsgrenzen',
          url: 'https://www.gkv-spitzenverband.de/krankenversicherung/kv_grundprinzipien/finanzierung/finanzierung.jsp',
          noteKey: 'faq:sources.de.gkvSpitzenverbandBeitragssatzeUndBeitragsbemessungsgrenzen',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'Destatis — Einkommens- und Verbrauchsstichprobe (EVS)',
          url: 'https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Einkommen-Konsum-Lebensbedingungen/_inhalt.html',
          noteKey: 'faq:sources.de.destatisEinkommensUndVerbrauchsstichprobeEvs',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.pensionProducts',
      sources: [
        {
          label: 'BMAS — Zusätzliche Altersvorsorge',
          url: 'https://www.bmas.de/DE/Soziales/Rente-und-Altersvorsorge/Zusaetzliche-Altersvorsorge/zusaetzliche-altersvorsorge.html',
          noteKey: 'faq:sources.de.bmasZusatzlicheAltersvorsorge',
        },
      ],
    },
  ],

  nl: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'CBS — Life expectancy',
          url: 'https://www.cbs.nl/en-gb/our-services/methods/statistical-methods/output/life-tables',
        },
        {
          label: 'SVB — AOW pension age',
          url: 'https://www.svb.nl/en/aow-pension/aow-age/your-aow-age',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'CBS — Consumer prices',
          url: 'https://www.cbs.nl/en-gb/economy/prices',
        },
        {
          label: 'DNB — Inflation outlook',
          url: 'https://www.dnb.nl/en/general-news/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'CBS — Average wages',
          url: 'https://www.cbs.nl/en-gb/labour-and-income',
        },
        {
          label: 'SVB — AOW pension amounts',
          url: 'https://www.svb.nl/en/aow-pension/aow-amount',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'Belastingdienst — Income tax brackets',
          url: 'https://www.belastingdienst.nl/wps/wcm/connect/en/individuals',
        },
        {
          label: 'Belastingdienst — Most important rates, amounts and percentages 2025',
          url: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontenten/belastingdienst/business/payroll_taxes/you_are_not_established_in_the_netherlands_are_you_required_to_withhold_payroll_taxes/when_you_are_going_to_withhold_payroll_taxes/calculating_payroll_taxes/rates/rates-2025/most-important-rates-amounts-percentages-2025',
          noteKey: 'faq:sources.nl.belastingdienstMostImportantRatesAmountsAnd',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'Nibud — Reference budgets',
          url: 'https://www.nibud.nl/',
          noteKey: 'faq:sources.nl.nibudReferenceBudgets',
        },
        {
          label: 'CBS — Household consumption',
          url: 'https://www.cbs.nl/en-gb/labour-and-income/income-and-spending',
          noteKey: 'faq:sources.nl.cbsHouseholdConsumption',
        },
      ],
    },
  ],

  pl: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'GUS — Life expectancy tables',
          url: 'https://stat.gov.pl/en/topics/population/life-expectancy/',
        },
        {
          label: 'ZUS — Retirement age',
          url: 'https://lang.zus.pl/benefits/old-age-pensions',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'GUS — Consumer price indices',
          url: 'https://stat.gov.pl/en/topics/prices-trade/price-indices/',
        },
        {
          label: 'NBP — Inflation report',
          url: 'https://nbp.pl/en/publications/inflation-report/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'GUS — Average gross wages',
          url: 'https://stat.gov.pl/en/topics/labour-market/working-employed-wages-and-salaries-cost-of-labour/',
        },
        {
          label: 'ZUS — Average pension benefits',
          url: 'https://www.zus.pl/baza-wiedzy/statystyka',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'KAS — Tax portal',
          url: 'https://www.podatki.gov.pl/pit/',
          noteKey: 'faq:sources.pl.kasTaxPortal',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'GUS — Household budget surveys',
          url: 'https://stat.gov.pl/en/topics/living-conditions/living-conditions/',
          noteKey: 'faq:sources.pl.gusHouseholdBudgetSurveys',
        },
      ],
    },
  ],

  pt: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'INE — Mortality tables',
          url: 'https://www.ine.pt/xportal/xmain?xpgid=ine_main&xpid=INE',
        },
        {
          label: 'Segurança Social — Idade normal de acesso',
          url: 'https://www.seg-social.pt/idade-normal-de-acesso-a-pensao-por-velhice',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'INE — Consumer price index',
          url: 'https://www.ine.pt/xportal/xmain?xpid=INE&xpgid=ine_indicadores&indOcorrCod=0009630',
        },
        {
          label: 'Banco de Portugal — Economic bulletin',
          url: 'https://www.bportugal.pt/en/publicacao/economic-bulletin-october-2023',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'INE — Average earnings',
          url: 'https://www.ine.pt/',
        },
        {
          label: 'Segurança Social — Pension amounts',
          url: 'https://www.seg-social.pt/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'Autoridade Tributária e Aduaneira (AT)',
          url: 'https://www.portaldasfinancas.gov.pt/',
          noteKey: 'faq:sources.pt.autoridadeTributariaEAduaneiraAt',
        },
        {
          label: 'Portal das Finanças — Artigo 68.º do CIRS (bracket table)',
          url: 'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs68.aspx',
          noteKey: 'faq:sources.pt.portalDasFinancasArtigo68O',
        },
        {
          label: 'Portal das Finanças — IRS-Jovem 2025 folheto',
          url: 'https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/Folheto_IRS_jovem_2025.pdf',
          noteKey: 'faq:sources.pt.portalDasFinancasIrsJovem2025',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'INE — Inquérito às Despesas das Famílias',
          url: 'https://www.ine.pt/xportal/xmain?xpid=INE&xpgid=ine_publicacoes&PUBLICACOESpub_boui=257795887&PUBLICACOESmodo=2',
          noteKey: 'faq:sources.pt.ineInqueritoAsDespesasDasFamilias',
        },
      ],
    },
  ],

  es: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'INE — Mortality tables',
          url: 'https://www.ine.es/dyngs/INEbase/en/operacion.htm?c=Estadistica_C&cid=1254736177004&menu=ultiDatos&idp=1254735573002',
        },
        {
          label: 'Seguridad Social — Edad de jubilación',
          url: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'INE — Consumer price index (IPC)',
          url: 'https://www.ine.es/dyngs/INEbase/en/operacion.htm?c=Estadistica_C&cid=1254736176802&menu=ultiDatos&idp=1254735976607',
        },
        {
          label: 'Banco de España — Macroeconomic projections',
          url: 'https://www.bde.es/wbe/en/publicaciones/analisis-economico-investigacion/proyecciones-macro/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'INE — EPA wage deciles (mean gross wage 2024)',
          url: 'https://www.ine.es/dyngs/Prensa/en/dsEPA2024.htm',
          noteKey: 'faq:sources.es.ineEpaWageDecilesMeanGross',
        },
        {
          label: 'INE — Wage structure survey',
          url: 'https://www.ine.es/dyngs/INEbase/en/operacion.htm?c=Estadistica_C&cid=1254736177025&menu=ultiDatos&idp=1254735976596',
        },
        {
          label: 'Seguridad Social — Pension statistics',
          url: 'https://www.inclusion.gob.es/w/la-seguridad-social-abona-10-3-millones-de-pensiones-a-9-3-millones-de-pensionistas-en-febrero-1',
          noteKey: 'faq:sources.es.seguridadSocialPensionStatistics',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'Agencia Tributaria — IRPF (general base)',
          url: 'https://sede.agenciatributaria.gob.es/',
          noteKey: 'faq:sources.es.agenciaTributariaIrpfGeneralBase',
        },
        {
          label: 'Agencia Tributaria — Base del ahorro (2025 scale)',
          url: 'https://www3.agenciatributaria.gob.es/Sede/irpf/novedades-impuesto/novedades-normativa-2024.html',
          noteKey: 'faq:sources.es.agenciaTributariaBaseDelAhorro2025',
        },
        {
          label: 'Agencia Tributaria — Pension contribution deduction limits',
          url: 'https://www3.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-ayuda-presentacion/irpf-2024/8-cumplimentacion-irpf/8_2-base-liquidable-general-base-ahorro/8_2_2-reducciones-aportaciones-prevision-social/8_2_2_6-aportaciones-anuales-maximas-limite-reduccion.html',
          noteKey: 'faq:sources.es.agenciaTributariaPensionContributionDeductionLimits',
        },
        {
          label: 'Seguridad Social — Cotización autónomos (RETA)',
          url: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/Autonomos/35039/35331',
          noteKey: 'faq:sources.es.seguridadSocialCotizacionAutonomosReta',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.pensionProducts',
      sources: [
        {
          label: 'DGSFP — Directorate General for Insurance and Pension Funds',
          url: 'https://www.dgsfp.mineco.gob.es/es/Paginas/default.aspx',
          noteKey: 'faq:sources.es.dgsfpDirectorateGeneralForInsuranceAnd',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'INE — Encuesta de Presupuestos Familiares',
          url: 'https://www.ine.es/dyngs/INEbase/en/operacion.htm?c=Estadistica_C&cid=1254736176806&menu=ultiDatos&idp=1254735976608',
          noteKey: 'faq:sources.es.ineEncuestaDePresupuestosFamiliares',
        },
      ],
    },
  ],

  hr: [
    {
      titleKey: 'faq:sources.categories.demographicsRetirementAge',
      sources: [
        {
          label: 'DZS — Life tables',
          url: 'https://podaci.dzs.hr/en/',
        },
        {
          label: 'HZMO — Statutory pension age',
          url: 'https://www.mirovinsko.hr/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.inflation',
      sources: [
        {
          label: 'DZS — Consumer price indices',
          url: 'https://podaci.dzs.hr/en/statistics/prices/',
        },
        {
          label: 'HNB — Inflation projections',
          url: 'https://www.hnb.hr/en/analyses-and-publications/macroeconomic-projections',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.incomeStatePension',
      sources: [
        {
          label: 'DZS — Average monthly wage',
          url: 'https://podaci.dzs.hr/en/statistics/labour-market/wages/',
        },
        {
          label: 'HZMO — Pension payment statistics',
          url: 'https://www.mirovinsko.hr/',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.taxPayroll',
      sources: [
        {
          label: 'Porezna uprava — Income tax (general rules and rates)',
          url: 'https://porezna-uprava.gov.hr/en/income-t-ax-information-on-the-general-rules-rates-taxpayer-and-submitting-annual-income-tax-return/7322',
          noteKey: 'faq:sources.hr.poreznaUpravaIncomeTaxGeneralRules',
        },
      ],
    },
    {
      titleKey: 'faq:sources.categories.costOfLivingRetirementBudgets',
      sources: [
        {
          label: 'DZS — Household Budget Survey',
          url: 'https://podaci.dzs.hr/en/archives/personal-consumption-and-poverty-indicators/results-of-household-budget-survey/',
          noteKey: 'faq:sources.hr.dzsHouseholdBudgetSurvey',
        },
      ],
    },
  ],
}

/** Return per-country sources for the active country (empty array if none). */
export function getDataSourcesFor(countryId: string): DataSourceCategory[] {
  return DATA_SOURCES_BY_COUNTRY[countryId] ?? []
}
