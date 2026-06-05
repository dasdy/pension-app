/**
 * Recommended data sources for the FAQ tab.
 *
 * Kept out of `CountryProfile` so per-country profile files stay focused on
 * numeric/math defaults. Links are presentation-only — used by FaqView to show
 * users where the bundled defaults came from and where to look for fresher
 * figures (inflation, life expectancy, retirement age, average salary, average
 * pension, tax rates).
 */

import { gl } from '../glossary'

export interface DataSourceLink {
  /** Anchor text, e.g. "ČSÚ — Average gross wage". */
  label: string
  /** Absolute URL. Opened in a new tab. */
  url: string
  /** Short muted-text clarifier shown beneath the link. May use `gl(term)` for jargon. */
  note?: string
}

export interface DataSourceCategory {
  /**
   * Section title shown above the list. Use the canonical names so categories
   * line up visually across countries:
   *   "Demographics & retirement age", "Inflation",
   *   "Income & state pension", "Tax & payroll",
   *   "Pension products" (only where regulator pages add real value).
   */
  title: string
  sources: DataSourceLink[]
}

/** Cross-country references — shown for every country below its own list. */
export const GENERAL_DATA_SOURCES: DataSourceCategory[] = [
  {
    title: 'Pensions & retirement systems',
    sources: [
      {
        label: 'OECD — Pensions at a Glance',
        url: 'https://www.oecd.org/pensions/oecd-pensions-at-a-glance-19991363.htm',
        note: 'Comparative report on pension policies and replacement rates across OECD countries.',
      },
      {
        label: 'ILO — World Social Protection Report',
        url: 'https://www.ilo.org/publications/world-social-protection-report-2020-22-social-protection-crossroads-pursuit',
        note: 'Statutory retirement ages and pension parameters worldwide.',
      },
    ],
  },
  {
    title: 'Inflation & macro',
    sources: [
      {
        label: 'World Bank — Inflation, consumer prices (annual %)',
        url: 'https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG',
        note: 'Long-run CPI series by country; useful for picking realistic μ and σ.',
      },
      {
        label: 'IMF — World Economic Outlook',
        url: 'https://www.imf.org/en/Publications/WEO',
        note: 'Inflation, GDP and unemployment forecasts updated twice yearly.',
      },
    ],
  },
  {
    title: 'Demographics & life expectancy',
    sources: [
      {
        label: 'WHO — Global Health Observatory life tables',
        url: 'https://www.who.int/data/gho/data/themes/mortality-and-global-health-estimates',
        note: 'Life expectancy at birth and at age 60, by country and sex.',
      },
      {
        label: 'World Bank — Life expectancy at birth',
        url: 'https://data.worldbank.org/indicator/SP.DYN.LE00.IN',
      },
    ],
  },
  {
    title: 'Tax policy',
    sources: [
      {
        label: 'OECD — Tax Database',
        url: 'https://www.oecd.org/tax/tax-policy/tax-database/',
        note: 'Personal income tax brackets, social-contribution rates and effective tax wedges.',
      },
    ],
  },
  {
    title: 'Asset-class returns & volatility',
    sources: [
      {
        label:
          'Damodaran (NYU Stern) — Historical Returns: Stocks, T.Bonds & T.Bills (1928–present)',
        url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html',
        note: 'Annual S&P 500 / 10-year Treasury / 3-month T-Bill returns. Used to derive the long-run σ and cross-asset correlations behind the Monte Carlo 3-factor model (equity ≈17%, bonds ≈6%, cash ≈1%; equity↔bonds ≈0.15).',
      },
    ],
  },
  {
    title: 'Cost of living & retirement budgets',
    sources: [
      {
        label: 'Numbeo — Cost of Living',
        url: 'https://www.numbeo.com/cost-of-living/',
        note: 'Crowdsourced consumer-price index by city/country (groceries, rent, utilities, transport).',
      },
      {
        label: 'Eurostat — Household budget surveys',
        url: 'https://ec.europa.eu/eurostat/web/household-budget-surveys',
        note: 'Harmonised household-budget surveys across EU countries; useful for comparing real consumption baskets.',
      },
    ],
  },
]

/** Per-country sources keyed by `CountryProfile.id`. */
export const DATA_SOURCES_BY_COUNTRY: Record<string, DataSourceCategory[]> = {
  cz: [
    {
      title: 'Demographics & retirement age',
      sources: [
        {
          label: 'ČSÚ — Life expectancy and mortality tables',
          url: 'https://csu.gov.cz/produkty/life-tables',
          note: 'Annual life tables (úmrtnostní tabulky) by sex and age.',
        },
        {
          label: 'MPSV — Statutory retirement age',
          url: 'https://mpsv.gov.cz/duchodove-pojisteni',
          note: 'Důchodový věk by year of birth; current schedule under the pension-reform laws.',
        },
      ],
    },
    {
      title: 'Inflation',
      sources: [
        {
          label: 'ČSÚ — Consumer price indices (CPI)',
          url: 'https://csu.gov.cz/inflation_rate',
          note: 'Monthly CPI plus historical series — basis for both μ and σ defaults.',
        },
        {
          label: 'ČNB — Monetary policy & inflation forecast',
          url: 'https://www.cnb.cz/en/monetary-policy/forecast/',
        },
      ],
    },
    {
      title: 'Income & state pension',
      sources: [
        {
          label: 'ČSÚ — Average gross monthly wage',
          url: 'https://csu.gov.cz/employees-and-wages',
          note: 'Quarterly průměrná hrubá mzda by sector and region.',
        },
        {
          label: 'ČSSZ — Pension statistics',
          url: 'https://www.cssz.cz/web/cz/statistiky',
          note: 'Average old-age pension paid (starobní důchod), updated quarterly.',
        },
      ],
    },
    {
      title: 'Tax & payroll',
      sources: [
        {
          label: 'Finanční správa',
          url: 'https://financnisprava.gov.cz/',
          note: 'Income-tax brackets, časový test for stocks, deduction caps for DIP/DPS/life insurance.',
        },
        {
          label: 'MFČR — Ministry of Finance',
          url: 'https://www.mfcr.cz/',
          note: 'Legislative changes to pension products and tax policy.',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'ČSÚ — Rodinné účty (household budget survey)',
          url: 'https://csu.gov.cz/prijmy-vydaje-a-zivotni-podminky-domacnosti',
          note: 'Annual spending by category for typical Czech households — food, housing, energy, transport.',
        },
        {
          label: 'MPSV — Životní a existenční minimum',
          url: 'https://mpsv.gov.cz/zivotni-a-existencni-minimum',
          note: 'Statutory subsistence thresholds; a useful floor for "minimum acceptable" retirement income.',
        },
      ],
    },
    {
      title: 'Pension products',
      sources: [
        {
          label: 'APS ČR — Association of Pension Companies',
          url: 'https://www.apsCR.cz/',
          note: 'Quarterly DPS / transformed-fund returns and fees across providers.',
        },
      ],
    },
  ],

  ua: [
    {
      title: 'Demographics & retirement age',
      sources: [
        {
          label: 'Держстат — Demographic statistics',
          url: 'https://www.ukrstat.gov.ua/',
          note: 'Life expectancy tables and population by age.',
        },
        {
          label: 'Пенсійний фонд України — Retirement age rules',
          url: 'https://www.pfu.gov.ua/',
          note: 'Statutory pension age and insured-service requirements.',
        },
      ],
    },
    {
      title: 'Inflation',
      sources: [
        {
          label: 'Держстат — Consumer price index',
          url: 'https://www.ukrstat.gov.ua/',
          note: 'Monthly CPI series; UA inflation is volatile (σ ≈ 5%+), check recent years.',
        },
        {
          label: 'НБУ — Inflation report',
          url: 'https://bank.gov.ua/en/monetary/report',
        },
      ],
    },
    {
      title: 'Income & state pension',
      sources: [
        {
          label: 'Держстат — Average wages',
          url: 'https://www.ukrstat.gov.ua/',
          note: 'Середньомісячна заробітна плата by sector and region.',
        },
        {
          label: 'Пенсійний фонд України — Pension payments',
          url: 'https://www.pfu.gov.ua/',
          note: 'Average state pension by category.',
        },
      ],
    },
    {
      title: 'Tax & payroll',
      sources: [
        {
          label: 'Державна податкова служба (ДПС)',
          url: 'https://tax.gov.ua/',
          note: 'PIT and military tax rates; ФОП (single-tax) Groups 1–4 rules.',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'Держстат — Витрати і ресурси домогосподарств',
          url: 'https://www.ukrstat.gov.ua/',
          note: 'Household income and expenditure survey; structure of spending by quintile.',
        },
      ],
    },
  ],

  uk: [
    {
      title: 'Demographics & retirement age',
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
      title: 'Inflation',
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
      title: 'Income & state pension',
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
      title: 'Tax & payroll',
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
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'PLSA — Retirement Living Standards',
          url: 'https://www.retirementlivingstandards.org.uk/',
          note: 'Annual income targets for a Minimum / Moderate / Comfortable retirement (single and couple).',
        },
        {
          label: 'ONS — Family spending in the UK',
          url: 'https://www.ons.gov.uk/peoplepopulationandcommunity/personalandhouseholdfinances/expenditure/bulletins/familyspendingintheuk/latest',
          note: 'Average weekly household expenditure by category and age group.',
        },
      ],
    },
  ],

  us: [
    {
      title: 'Demographics & retirement age',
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
      title: 'Inflation',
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
      title: 'Income & state pension',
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
      title: 'Tax & payroll',
      sources: [
        {
          label: 'IRS — Federal income tax brackets',
          url: 'https://www.irs.gov/filing/federal-income-tax-rates-and-brackets',
        },
        {
          label: 'SSA — Contribution and benefit base',
          url: 'https://www.ssa.gov/oact/cola/cbb.html',
          note: 'OASDI/Medicare payroll rates and wage base.',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'BLS — Consumer Expenditure Survey',
          url: 'https://www.bls.gov/cex/',
          note: 'Annual spending by category for households aged 65+ and other demographics.',
        },
        {
          label: 'EPI — Family Budget Calculator',
          url: 'https://www.epi.org/resources/budget/',
          note: 'County-level cost of a modest but adequate standard of living.',
        },
      ],
    },
  ],

  ca: [
    {
      title: 'Demographics & retirement age',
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
      title: 'Inflation',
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
      title: 'Income & state pension',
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
      title: 'Tax & payroll',
      sources: [
        {
          label: 'CRA — Federal tax rates',
          url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/canadian-income-tax-rates-individuals-current-previous-years.html',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'Statistics Canada — Household spending',
          url: 'https://www150.statcan.gc.ca/n1/en/subjects/income_pensions_and_wealth/household_spending',
          note: 'Survey of Household Spending: annual expenditure by category and province.',
        },
        {
          label: 'ESDC — Market Basket Measure',
          url: 'https://www.canada.ca/en/employment-social-development/programs/poverty-reduction.html',
          note: 'Official poverty line — cost of a modest, basic basket of goods and services by region.',
        },
      ],
    },
  ],

  de: [
    {
      title: 'Demographics & retirement age',
      sources: [
        {
          label: 'Destatis — Life expectancy (Sterbetafeln)',
          url: 'https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Sterbefaelle-Lebenserwartung/_inhalt.html',
        },
        {
          label: 'Deutsche Rentenversicherung — Regelaltersgrenze',
          url: 'https://www.deutsche-rentenversicherung.de/DRV/DE/Rente/Allgemeine-Informationen/Renteneintrittsalter/renteneintrittsalter.html',
          note: 'Statutory retirement age, currently rising to 67 by 2031.',
        },
      ],
    },
    {
      title: 'Inflation',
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
      title: 'Income & state pension',
      sources: [
        {
          label: 'Destatis — Verdienste (average gross earnings)',
          url: 'https://www.destatis.de/DE/Themen/Arbeit/Verdienste/_inhalt.html',
        },
        {
          label: 'Deutsche Rentenversicherung — Rentenbestand & -höhe',
          url: 'https://www.deutsche-rentenversicherung.de/DRV/DE/Experten/Zahlen-und-Fakten/Statistiken-und-Berichte/statistiken-und-berichte_node.html',
          note: 'Average gross old-age pension (Altersrente) by sex and Bundesland.',
        },
      ],
    },
    {
      title: 'Tax & payroll',
      sources: [
        {
          label: 'BMF — Einkommensteuertarif',
          url: 'https://www.bmf-steuerrechner.de/',
          note: 'Official tax calculator and the 2025 progressive ESt formula (Grundfreibetrag, Knotenpunkte, Spitzensteuersatz).',
        },
        {
          label: 'GKV-Spitzenverband — Beitragssätze und Beitragsbemessungsgrenzen',
          url: 'https://www.gkv-spitzenverband.de/krankenversicherung/kv_grundprinzipien/finanzierung/finanzierung.jsp',
          note: 'Annual KV/PV/RV/AV rates and the BBG ceilings used in the bundled net-salary model.',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'Destatis — Einkommens- und Verbrauchsstichprobe (EVS)',
          url: 'https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Einkommen-Konsum-Lebensbedingungen/_inhalt.html',
          note: 'Five-yearly household consumption survey by category, household type, and income quintile.',
        },
      ],
    },
    {
      title: 'Pension products',
      sources: [
        {
          label: 'BMAS — Zusätzliche Altersvorsorge',
          url: 'https://www.bmas.de/DE/Soziales/Rente-und-Altersvorsorge/Zusaetzliche-Altersvorsorge/zusaetzliche-altersvorsorge.html',
          note: 'Authoritative overview of bAV, Riester-Rente and Basisrente (Rürup), incl. Zulagen and tax treatment.',
        },
      ],
    },
  ],

  nl: [
    {
      title: 'Demographics & retirement age',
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
      title: 'Inflation',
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
      title: 'Income & state pension',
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
      title: 'Tax & payroll',
      sources: [
        {
          label: 'Belastingdienst — Income tax brackets',
          url: 'https://www.belastingdienst.nl/wps/wcm/connect/en/individuals',
        },
        {
          label: 'Belastingdienst — Most important rates, amounts and percentages 2025',
          url: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontenten/belastingdienst/business/payroll_taxes/you_are_not_established_in_the_netherlands_are_you_required_to_withhold_payroll_taxes/when_you_are_going_to_withhold_payroll_taxes/calculating_payroll_taxes/rates/rates-2025/most-important-rates-amounts-percentages-2025',
          note: 'Canonical 2025 Box 1 brackets, algemene heffingskorting and arbeidskorting maxima plus their phase-out parameters — the source for the bundled NL net-salary model.',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'Nibud — Reference budgets',
          url: 'https://www.nibud.nl/',
          note: 'National budget institute; benchmark household budgets including retiree (AOW) examples.',
        },
        {
          label: 'CBS — Household consumption',
          url: 'https://www.cbs.nl/en-gb/labour-and-income/income-and-spending',
          note: 'Household consumption expenditure by category.',
        },
      ],
    },
  ],

  pl: [
    {
      title: 'Demographics & retirement age',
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
      title: 'Inflation',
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
      title: 'Income & state pension',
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
      title: 'Tax & payroll',
      sources: [
        {
          label: 'KAS — Tax portal',
          url: 'https://www.podatki.gov.pl/pit/',
          note: 'PIT brackets and IKE / IKZE limits.',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'GUS — Household budget surveys',
          url: 'https://stat.gov.pl/en/topics/living-conditions/living-conditions/',
          note: 'Annual household expenditure by category, household type, and income quintile.',
        },
      ],
    },
  ],

  pt: [
    {
      title: 'Demographics & retirement age',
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
      title: 'Inflation',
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
      title: 'Income & state pension',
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
      title: 'Tax & payroll',
      sources: [
        {
          label: 'Autoridade Tributária e Aduaneira (AT)',
          url: 'https://www.portaldasfinancas.gov.pt/',
          note: 'IRS brackets and social-security contribution rates (TSU).',
        },
        {
          label: 'Portal das Finanças — Artigo 68.º do CIRS (bracket table)',
          url: 'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs68.aspx',
          note: 'Statutory IRS bracket schedule — source for the 2025 ceilings and rates (13% / 16.5% / 22% / 25% / 32% / 35.5% / 43.5% / 45% / 48%).',
        },
        {
          label: 'Portal das Finanças — IRS-Jovem 2025 folheto',
          url: 'https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/Folheto_IRS_jovem_2025.pdf',
          note: 'Official 2025 guide: relief tiers (100% year 1 → 25% years 8–10), 55× IAS annual cap, eligibility for under-35s on category A/B income.',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'INE — Inquérito às Despesas das Famílias',
          url: 'https://www.ine.pt/xportal/xmain?xpid=INE&xpgid=ine_publicacoes&PUBLICACOESpub_boui=257795887&PUBLICACOESmodo=2',
          note: 'Household expenditure survey by category, age group and region.',
        },
      ],
    },
  ],

  es: [
    {
      title: 'Demographics & retirement age',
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
      title: 'Inflation',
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
      title: 'Income & state pension',
      sources: [
        {
          label: 'INE — EPA wage deciles (mean gross wage 2024)',
          url: 'https://www.ine.es/dyngs/Prensa/en/dsEPA2024.htm',
          note: 'Mean gross monthly wage €2 385.6 (2024); median €2 001.4 — basis for the salary default.',
        },
        {
          label: 'INE — Wage structure survey',
          url: 'https://www.ine.es/dyngs/INEbase/en/operacion.htm?c=Estadistica_C&cid=1254736177025&menu=ultiDatos&idp=1254735976596',
        },
        {
          label: 'Seguridad Social — Pension statistics',
          url: 'https://www.inclusion.gob.es/w/la-seguridad-social-abona-10-3-millones-de-pensiones-a-9-3-millones-de-pensionistas-en-febrero-1',
          note: 'Distinguish pensión media del sistema (~€1 307) vs pensión media de jubilación (~€1 501, 2025) — the app default tracks jubilación.',
        },
      ],
    },
    {
      title: 'Tax & payroll',
      sources: [
        {
          label: 'Agencia Tributaria — IRPF (general base)',
          url: 'https://sede.agenciatributaria.gob.es/',
          note: `State ${gl('irpf')} schedule; ${gl('comunidadAutonoma', 'comunidad autónoma')} surcharges add several points in many regions.`,
        },
        {
          label: 'Agencia Tributaria — Base del ahorro (2025 scale)',
          url: 'https://www3.agenciatributaria.gob.es/Sede/irpf/novedades-impuesto/novedades-normativa-2024.html',
          note: `${gl('rendimientosCapitalMobiliario', 'Savings-income')} brackets 19/21/23/27/30% (top rate 30% from 1 Jan 2025, Ley 7/2024).`,
        },
        {
          label: 'Agencia Tributaria — Pension contribution deduction limits',
          url: 'https://www3.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-ayuda-presentacion/irpf-2024/8-cumplimentacion-irpf/8_2-base-liquidable-general-base-ahorro/8_2_2-reducciones-aportaciones-prevision-social/8_2_2_6-aportaciones-anuales-maximas-limite-reduccion.html',
          note: '€1 500 individual + up to €8 500 employer-plan increment; €10 000 combined; 30% of net income cap.',
        },
        {
          label: 'Seguridad Social — Cotización autónomos (RETA)',
          url: 'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/Autonomos/35039/35331',
          note: 'Official RETA cuota tramos — the app uses a stylised ladder.',
        },
      ],
    },
    {
      title: 'Pension products',
      sources: [
        {
          label: 'DGSFP — Directorate General for Insurance and Pension Funds',
          url: 'https://www.dgsfp.mineco.gob.es/es/Paginas/default.aspx',
          note: 'Regulation and supervision of pension plans, PIAS and insurance-wrapped savings.',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'INE — Encuesta de Presupuestos Familiares',
          url: 'https://www.ine.es/dyngs/INEbase/en/operacion.htm?c=Estadistica_C&cid=1254736176806&menu=ultiDatos&idp=1254735976608',
          note: 'Household budget survey: annual spending by category and household type.',
        },
      ],
    },
  ],

  hr: [
    {
      title: 'Demographics & retirement age',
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
      title: 'Inflation',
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
      title: 'Income & state pension',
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
      title: 'Tax & payroll',
      sources: [
        {
          label: 'Porezna uprava — Income tax (general rules and rates)',
          url: 'https://porezna-uprava.gov.hr/en/income-t-ax-information-on-the-general-rules-rates-taxpayer-and-submitting-annual-income-tax-return/7322',
          note: 'Bracket schedule (lower / higher rate up to and above €60 000/yr), €600/mo personal allowance, mandatory pension 20%, and the municipal-surtax rates that vary the headline lower-band figure (Zagreb 23%, smaller towns lower).',
        },
      ],
    },
    {
      title: 'Cost of living & retirement budgets',
      sources: [
        {
          label: 'DZS — Household Budget Survey',
          url: 'https://podaci.dzs.hr/en/archives/personal-consumption-and-poverty-indicators/results-of-household-budget-survey/',
          note: 'Annual household expenditure by category and household composition.',
        },
      ],
    },
  ],
}

/** Return per-country sources for the active country (empty array if none). */
export function getDataSourcesFor(countryId: string): DataSourceCategory[] {
  return DATA_SOURCES_BY_COUNTRY[countryId] ?? []
}
