export interface InfoContent {
  title: string
  body: string
  link?: string
  linkText?: string
}

/** Centralized blurbs for (i) popovers — aligned with pension-est-prototype/lib/inputs.js */
export const INFO: Record<string, InfoContent> = {
  simulations: {
    title: 'How simulations work here',
    body:
      '<p><strong>Deterministic charts</strong> use your slider inputs only: assumed returns compound monthly until retirement; drawdown maths is fixed.</p>' +
      '<p><strong>Monte Carlo</strong> runs 200 futures on a <strong>simplified single balance</strong>: each year picks a normally-distributed portfolio return around your weighted-average product return with volatility tied to your stocks share (see chart footnote when crisis is off). Contributions follow your <strong>inflation-linked contribution</strong> setting when enabled (rising annual total); otherwise they stay at a fixed yearly amount. In Real mode bands are discounted by inflation.</p>' +
      '<p><strong>Sensitivity tornado</strong>: each row tweaks <strong>one</strong> thing while holding everything else at your baseline (“ceteris paribus”).</p>',
  },
  lifeExp: {
    title: 'Life expectancy',
    body:
      'Your retirement plan ends here — withdrawals are sized so the portfolio is fully depleted by this age. Czech average is ~76 (men) / ~82 (women), but planning 3–5 years above the average is a common buffer against living longer than expected.',
    link: 'https://en.wikipedia.org/wiki/List_of_countries_by_life_expectancy',
    linkText: 'Life-expectancy tables',
  },
  salary: {
    title: 'Monthly gross salary',
    body:
      'Your pre-tax employer-side pay (hrubá mzda). We derive net by subtracting <strong>social 7.1%</strong>, <strong>health 4.5%</strong>, and <strong>15% income tax</strong> minus the <strong>2 570 Kč/mo</strong> personal credit (sleva na poplatníka). Income above ~140 000 Kč/mo is taxed at 23%.',
    link: 'https://www.mfcr.cz/en/',
    linkText: 'Czech Ministry of Finance',
  },
  investRate: {
    title: 'Investment rate',
    body:
      'Share of your <strong>net</strong> salary going into all retirement products combined. Moving the slider scales every product proportionally to its current weight. Czech households save ~10–15% on average; financial-independence guidance typically suggests 20%+.',
  },
  necessary: {
    title: 'Necessary expenses',
    body:
      'Non-negotiable monthly outflows: rent or mortgage, utilities, food, transport, basic insurance. Used here as a sanity check — investing + essentials should leave room for discretionary spending and an emergency buffer.',
  },
  stocks: {
    title: 'Stocks / brokerage account',
    body:
      'Self-directed ETF or stock portfolio at a Czech or EU broker. <strong>0% capital-gains tax</strong> if positions are held 3+ years (časový test) or if you realise ≤100 000 Kč/year. No tax deduction on contributions, but the most flexible and historically highest-returning bucket.',
    link: 'https://www.financnisprava.cz/',
    linkText: 'Finanční správa: time test',
  },
  dip: {
    title: 'DIP — Dlouhodobý investiční produkt',
    body:
      'Long-Term Investment Product introduced 2024. Contributions are tax-deductible up to <strong>48 000 Kč/yr</strong> (shared cap with DPS + life insurance). Employer can also contribute up to 50 000 Kč/yr tax-free. Locked until age 60 and held at least 10 years.',
    link: 'https://www.mfcr.cz/en/',
    linkText: 'About DIP',
  },
  dps: {
    title: 'DPS — Doplňkové penzijní spoření',
    body:
      'State-supported supplementary pension. Pay <strong>1 700–3 400 Kč/mo</strong> to capture the full state contribution (up to 340 Kč/mo). Amounts above 1 700 Kč/mo are tax-deductible (shared 48k cap). Withdraw from age 60.',
    link: 'https://cs.wikipedia.org/wiki/Doplňkové_penzijní_spoření',
    linkText: 'Wikipedia (CS)',
  },
  savings: {
    title: 'Stavební spoření',
    body:
      'Building-savings account. Earn the <strong>10% state subsidy</strong> on annual deposits up to 20 000 Kč (max 2 000 Kč/yr). 6-year lock-in. Conservative product — typically 2–3% returns, used for housing or just stable growth.',
    link: 'https://cs.wikipedia.org/wiki/Stavební_spoření',
    linkText: 'Wikipedia (CS)',
  },
  insurance: {
    title: 'Životní pojištění (investment life insurance)',
    body:
      'Life insurance with a savings/investment component. Premiums are tax-deductible up to <strong>48 000 Kč/yr</strong> (shared cap with DIP + DPS). Withdrawals tax-free if held until age 60 + at least 5 years. Fees tend to be high — compare carefully with DIP.',
  },
  deposits: {
    title: 'Bank deposits',
    body:
      'Plain savings or term-deposit accounts. Interest is taxed at <strong>15%</strong> withholding. Liquid and capital-safe but typically yields at or below inflation — useful for the emergency buffer, not as a long-term retirement engine.',
  },
  returnRate: {
    title: 'Expected annual return',
    body:
      'Long-run annualised return you expect from this product. Rough historical real-return guideposts: <strong>global stocks 5–8%</strong>, <strong>balanced funds 3–5%</strong>, <strong>bonds 1–3%</strong>, <strong>deposits ~0%</strong> after inflation. We compound monthly.',
  },
  withdrawTax: {
    title: 'Withdrawal tax',
    body:
      'Tax applied to the gross monthly draw from this product at retirement. Most Czech long-term products are <strong>0%</strong> at maturity (DIP, DPS, stav. spoř., život. poj.). Stocks held 3+ years are 0%. Bank-deposit interest is the main exception at <strong>15%</strong>.',
  },
  statePension: {
    title: 'State pension (důchod)',
    body:
      'Estimated monthly old-age pension from ČSSZ. Depends on contribution years and personal assessment base. Full-career pensions are currently roughly <strong>18 000–22 000 Kč/mo</strong>. Indexed to inflation — we grow it with your inflation assumption.',
    link: 'https://www.cssz.cz/en/',
    linkText: 'ČSSZ',
  },
  inflation: {
    title: 'Long-run inflation',
    body:
      'Annual consumer-price inflation you assume over your investment horizon. Czech long-run average is ~2–3% (the CNB targets 2%). Used to (a) discount future Kč into today\'s Kč in "real" mode, and (b) escalate the state pension to retirement.',
    link: 'https://www.cnb.cz/en/monetary-policy/inflation-targeting/',
    linkText: 'CNB inflation target',
  },
  scaleContributions: {
    title: 'Inflation-linked contributions',
    body:
      'When checked, monthly amounts you entered are treated as starting values in <strong>nominal Kč today</strong> and are scaled upward each simulated year by your inflation assumption (state bonuses ride along). When unchecked, nominal contributions stay flat until retirement.',
  },
  scaleSalary: {
    title: 'Inflation-linked salary path (display)',
    body:
      'When checked—only in effect in <strong>nominal mode</strong> for the replacement gauge—your gross salary is assumed to grow with inflation for comparing retirement income to a future wage track. Contributions are not automatically changed by this checkbox. Charts can show gross salary rising by age accordingly.',
  },
  retirementReturn: {
    title: 'Return during retirement',
    body:
      'Expected annualised return on what\'s left of the portfolio while you\'re drawing it down. Usually lower than the accumulation return because allocations shift toward bonds and cash for stability — typical glidepath assumes 2–4%.',
  },
}

export const INFO_PRODUCT: Record<string, Partial<Record<string, InfoContent>>> = {
  stocks: {
    returnRate: {
      title: 'Stocks — expected annual return',
      body:
        'Long-run nominal returns of <strong>6–9%</strong> for global equity index funds (≈ 5–7% real). Year-to-year swings of ±15–25% are normal — the average only shows up over 15+ year horizons.',
    },
    withdrawTax: {
      title: 'Stocks — withdrawal tax',
      body:
        '<strong>0%</strong> if positions are held 3+ years (časový test) or if you realise ≤ <span class="num">100 000 Kč</span> of sales/year. Sell sooner above the limit → <strong>15%</strong> on the gain.',
      link: 'https://www.financnisprava.cz/',
      linkText: 'Finanční správa: time test',
    },
  },
  dip: {
    returnRate: {
      title: 'DIP — expected annual return',
      body:
        'Depends on the fund you pick — typically <strong>4–7%</strong> for balanced or equity-tilted DIP funds. Choose conservative funds in your last decade before 60 to lock in gains.',
    },
    withdrawTax: {
      title: 'DIP — withdrawal tax',
      body:
        '<strong>0%</strong> if held to age 60 AND for at least 10 years from the first deposit. Withdrawing earlier → past tax deductions must be repaid; no extra income tax on the gains themselves.',
    },
  },
  dps: {
    returnRate: {
      title: 'DPS — expected annual return',
      body:
        'Conservative funds <strong>2–3%</strong>; balanced/dynamic DPS funds <strong>3–5%</strong>. Fees are regulated and lower than older "transformed" pension funds.',
    },
    withdrawTax: {
      title: 'DPS — withdrawal tax',
      body:
        '<strong>0%</strong> on the lump sum at age 60+ with 10+ years of contributions. Early termination → forfeit all state contributions accumulated.',
    },
  },
  savings: {
    returnRate: {
      title: 'Stavební spoření — expected return',
      body:
        'Bank-set interest rate, typically <strong>2–3%</strong>. The 10% state subsidy on the first <span class="num">20 000 Kč</span>/yr effectively boosts the real return for small deposits.',
    },
    withdrawTax: {
      title: 'Stavební spoření — withdrawal tax',
      body:
        '<strong>0%</strong> after the 6-year lock-in. Pulling out earlier forfeits the state subsidies but the interest itself is still tax-free.',
    },
  },
  insurance: {
    returnRate: {
      title: 'Životní pojištění — expected return',
      body:
        'Investment-life-insurance funds typically <strong>2–4%</strong> after fees. Watch out for entry loads and TER — quoted gross returns often don\'t match what lands in your account.',
    },
    withdrawTax: {
      title: 'Životní pojištění — withdrawal tax',
      body:
        '<strong>0%</strong> if paid out at age 60+ AND the contract was active 5+ years. Cashing in early → past deductions must be repaid; gains may be taxed at 15%.',
    },
  },
  deposits: {
    returnRate: {
      title: 'Bank deposits — expected return',
      body:
        'Savings and term-deposit rates track the CNB base rate: <strong>0–4%</strong> nominal in normal times, almost always below inflation over long horizons.',
    },
    withdrawTax: {
      title: 'Bank deposits — withdrawal tax',
      body:
        '<strong>15%</strong> withholding on interest, deducted automatically by the bank. The principal is never taxed — but inflation quietly chips away at it.',
    },
  },
}
