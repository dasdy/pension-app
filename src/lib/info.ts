import { gl, GLOSSARY } from './glossary'
import { MC_PATH_COUNT } from './mcConfig'

export interface InfoContent {
  /** Plain text only — rendered in the popover heading and aria-label; put glossary terms in `body`. */
  title: string
  /** Glossary-HTML string: use `gl(term)` for jargon (rendered via `dangerouslySetInnerHTML`). */
  body: string
  link?: string | undefined
  linkText?: string | undefined
}

/**
 * Centralized blurbs for (i) popovers that are not country-specific.
 * Product-specific blurbs (Stocks, DPS, ISA, SIPP, …) live alongside their
 * `ProductDef` in `lib/countries/<country>.ts` — that's where contributors
 * should add or edit them when introducing new products.
 */
export const INFO = {
  simulations: {
    title: 'How simulations work here',
    body:
      '<p><strong>Deterministic charts</strong> use your slider inputs only: during working life each product compounds <strong>once a year</strong>, with that year’s contributions added at year-end; drawdown then runs month-by-month.</p>' +
      `<p><strong>${gl('monteCarlo')}</strong> runs ${MC_PATH_COUNT} futures on <strong>per-product balances</strong> driven by a 3-factor model (equity / bonds / cash): each <em>working</em> year draws correlated shocks for the three factors and grows every product by its own factor mix — so diversification shows up in the spread (see chart footnote when crisis is off). After retirement the whole pot instead grows at your single <em>return during retirement</em> assumption (with proportionally de-risked volatility), matching the deterministic projection. Contributions follow your <strong>inflation-linked contribution</strong> setting when enabled (rising annual total); otherwise they stay at a fixed yearly amount. In Real mode bands are discounted by inflation.</p>` +
      `<p><strong>Sensitivity tornado</strong>: each row tweaks <strong>one</strong> thing while holding everything else at your baseline (“${gl('ceterisParibus')}”).</p>`,
  },
  currentAge: {
    title: 'Current age',
    body: 'Your age today — the starting point of the projection. Contributions run from here until your retirement age, and every figure is expressed in today’s money while the Real toggle is on.',
  },
  lifeExp: {
    title: 'Life expectancy',
    body: 'Your retirement plan ends here — withdrawals are sized so the portfolio is fully depleted by this age. Because this is roughly a <strong>median</strong>, planning to it means about half of people outlive the plan. Use the <strong>Median / 75th / 90th / 95th</strong> chips below the field to plan to a longevity <em>percentile</em> instead (e.g. 90th = the age only ~10% exceed) — a transparent buffer against living longer than expected. The percentile age comes from a generic Gompertz longevity curve, not a country- or sex-specific table.',
    link: 'https://en.wikipedia.org/wiki/List_of_countries_by_life_expectancy',
    linkText: 'Life-expectancy tables',
  },
  salary: {
    title: 'Gross salary',
    body: "Your pre-tax employer-side pay. Use the <strong>/mo</strong> · <strong>/yr</strong> toggle to switch between monthly and yearly input — the other figure is shown beneath the field. We derive net by applying the active country's payroll model (income tax, social/national insurance, credits); see the breakdown line under the Net widget.",
  },
  investRate: {
    title: 'Investment rate',
    body: 'Share of your <strong>net</strong> salary going into all retirement products combined. Moving the slider scales every product proportionally to its current weight. Financial-independence guidance typically suggests 20%+.',
  },
  necessary: {
    title: 'Necessary expenses',
    body: 'Non-negotiable monthly outflows: rent or mortgage, utilities, food, transport, basic insurance. Used here as a sanity check — investing + essentials should leave room for discretionary spending and an emergency buffer.',
  },
  fi: {
    title: 'Years until FI',
    body: `${gl('fi', 'Financial Independence')}: portfolio large enough that a ${gl('swr', '4% withdrawal rate')} covers your monthly spending. Target = monthly spending × 12 × 25. <strong>Lifestyle</strong> uses today's net salary minus contributions (everything you currently spend). <strong>Lean</strong> uses only your necessary expenses (the floor). Computed in today's money — invariant under the real/nominal toggle. Counts only the years up to your retirement age — if the private pot doesn't reach the target by then, it shows &ldquo;&mdash;&rdquo;. Does not include government pension - assumes you won't get/need one.`,
  },
  coastFi: {
    title: 'Coast-FIRE',
    body: `${gl('coastFi')} asks a different question from <strong>Years until FI</strong>: not "when do you hit the number", but "could you <strong>stop contributing today</strong> and still reach it by retirement on growth alone?". We re-run the projection with every monthly contribution set to zero and ${gl('employerMatch', 'employer matches')} off — so only the money <strong>already</strong> in your products keeps compounding — and check whether that coasting balance clears the same ${gl('fi', 'FI')} target (today's spending × 12 × 25) by your retirement age. <strong>Reached</strong> means your existing pot is already enough; further saving just brings the date forward or builds a buffer (the gap to "Barista-FIRE", where light part-time work covers the rest). <strong>Not yet</strong> means ongoing saving is still required. Computed in today's money, like the FI figure.`,
  },
  goalSeek: {
    title: 'Reach your target',
    body: "Reverse-solver: given a target monthly retirement income (private after-tax + state pension, in today's money), we bisect the total monthly contribution across your products needed to hit it. The default target is your current spending from the FI baseline — <strong>Lifestyle</strong> (net minus contributions) or <strong>Lean</strong> (necessary expenses only). Type your own to override; reset returns to the default. Always computed in today's money, so it doesn't move with the real/nominal toggle.",
  },
  returnRate: {
    title: 'Expected annual nominal return (gross)',
    body:
      `Long-run annualised return you expect from this product, <strong>before fees</strong> and <strong>before inflation</strong> — the engine subtracts the ${gl('ter')} on the next row and treats this number as a ${gl('nominal')} rate throughout. Inflation is applied separately (real-mode deflation, contribution scaling, state-pension escalation). It applies <strong>until retirement</strong>; after that every product grows at the single <em>return during retirement</em> rate.` +
      `<p>Rough long-run ${gl('nominal')} guideposts (≈2% inflation): <strong>global stocks 6–9%</strong>, <strong>balanced funds 4–6%</strong>, <strong>bonds 2–4%</strong>, <strong>deposits 1–3%</strong>. If you only have a real-return figure, gross it up: <em>nominal ≈ (1 + real) × (1 + inflation) − 1</em>.</p>` +
      `<p>Markets don't grow in a straight line, and the bumps quietly cost you: a year of +20% then −20% leaves you <em>down 4%</em>, not flat. So the dashboard grows your savings a little slower than the figure you type — about <strong>5.6% for a 7% stock fund</strong>. That haircut is called ${gl('volatilityDrag')}. It keeps the headline projection from looking rosier than a typical ${gl('monteCarlo', 'Monte Carlo')} run.</p>`,
  },
  fees: {
    title: 'Fees / Total Expense Ratio (TER)',
    body: `Annual fees charged by the fund or wrapper — fund ${gl('ter')}, platform/admin fees, insurance loads. Subtracted from the gross return everywhere it's used (accumulation, ${gl('monteCarlo', 'Monte Carlo')}, ${gl('drawdown')}). Rough guide: passive index ETFs <strong>0.05–0.30%</strong>, workplace pensions <strong>0.30–0.80%</strong>, regulated 3rd-pillar funds <strong>0.50–1.20%</strong>, investment life insurance <strong>1.5–2.5%</strong>. Over 30 years at 7% gross return, a 1.5% ${gl('ter')} eats roughly <strong>30% of your terminal wealth</strong> — small numbers, large compounding cost.`,
    link: 'https://en.wikipedia.org/wiki/Total_expense_ratio',
    linkText: 'Total Expense Ratio (Wikipedia)',
  },
  withdrawTax: {
    title: 'Withdrawal tax',
    body: "Tax applied to the gross monthly draw from this product at retirement. Country-specific — see each product's own info popover for the exact rule used.",
  },
  statePension: {
    title: 'State pension',
    body:
      "Estimated monthly state pension in <strong>today's money</strong> (real purchasing power). " +
      `In <strong>Real</strong> mode totals use this figure as-is — it stays constant in real terms, like a ${gl('cpi')}-indexed pension. ` +
      'In <strong>Nominal</strong> mode the same input is escalated to the start of retirement using your inflation assumption.',
  },
  inflation: {
    title: 'Long-run inflation',
    body: `Annual consumer-price inflation you assume over your investment horizon (the ${gl('ar1')} mean when volatility is on). Used to (a) discount future amounts into today's money in "real" mode, and (b) escalate the state pension to retirement.`,
  },
  modelInflationVolatility: {
    title: 'Inflation volatility (AR(1))',
    body:
      `<p><strong>On:</strong> ${gl('monteCarlo', 'Monte Carlo')} draws yearly inflation around your slider mean with country-specific ${gl('sigma')} and persistence ${gl('rho')}. Deterministic charts and Dashboard KPIs use a <strong>conservative</strong> fixed rate of mean + 0.5σ (same horizon compounding as before).</p>` +
      `<p><strong>Off:</strong> inflation stays at your slider rate everywhere — ${gl('monteCarlo', 'Monte Carlo')} included (${gl('sigma')} = 0).</p>` +
      `<p>${gl('sigma')} and ${gl('rho')} are set per country in the model; they are not editable here. Use the Visuals tornado “Inflation σ” row (real mode) to see how band width changes when σ is zero vs doubled.</p>`,
    link: GLOSSARY.ar1.href,
    linkText: 'AR(1) process (Wikipedia)',
  },
  scaleContributions: {
    title: 'Inflation-linked contributions',
    body: "When checked, monthly amounts you entered are treated as starting values in <strong>today's money</strong> and are scaled upward each simulated year by your inflation assumption (state bonuses ride along). When unchecked, nominal contributions stay flat until retirement.",
  },
  taxDeductionRefund: {
    title: 'Tax deduction refund (working years)',
    body: `Qualifying pension premiums reduce your ${gl('pit')} base up to the legal annual ${gl('cap')}. The model estimates your ${gl('marginalRate', 'marginal tax rate')} from gross salary and <strong>reinvests the refund into the same products</strong> (pro-rata to deductible amounts). Early-exit clawback of past deductions is <strong>not</strong> modelled.`,
  },
  employerMatch: {
    title: 'Employer pension match',
    body: `Optional ${gl('employerMatch')} added on top of your contribution — modelled as a % of <strong>gross monthly salary</strong> into the selected product. Real schemes vary (match your %, caps, vesting); use the product info popover for country-specific notes.`,
  },
  scaleSalary: {
    title: 'Inflation-linked salary path (display)',
    body: `When checked—only in effect in <strong>nominal mode</strong> for the ${gl('replacementRate', 'replacement')} gauge—your gross salary is assumed to grow with inflation for comparing retirement income to a future wage track. Contributions are not automatically changed by this checkbox. Charts can show gross salary rising by age accordingly.`,
  },
  retirementReturn: {
    title: 'Return during retirement (nominal)',
    body:
      `Expected annualised ${gl('nominal')} return on what's left of the portfolio while you're drawing it down — same convention as the per-product return above, inflation handled separately.` +
      `<p>This is <strong>one rate for the whole pot</strong>: from your retirement age it <em>replaces</em> each product's own return, so a cash product and an equity product both grow at this figure. Fees still apply — we subtract your products' fees, weighted by each product's balance at retirement.</p>` +
      `<p>Usually lower than the accumulation return because allocations shift toward bonds and cash for stability; a typical bond-heavy ${gl('glidepath')} sits around <strong>3–5% nominal</strong> (roughly 1–3% real at 2% inflation). Both the projection and the Monte Carlo simulation grow the pot at this rate after retirement, and lowering it narrows the simulated return swings — the model reads a lower retirement return as a more de-risked, bond/cash-heavy portfolio.</p>`,
  },
  withdrawalMode: {
    title: 'Withdrawal sizing',
    body:
      '<p>How big the monthly draw is — separate from <em>sequencing</em> (which product it comes from).</p>' +
      '<p><strong>Amortise to life expectancy:</strong> the draw is solved so the <strong>deterministic projection</strong> spends the pot down to zero exactly at your life-expectancy age. The monthly figure is whatever depletes the pot — it adapts to your portfolio and return assumptions. Because it assumes one fixed return, the real pot can finish earlier or leave a balance when returns vary (the Monte Carlo survival curve shows that spread).</p>' +
      `<p><strong>Fixed rate (${gl('swr', 'the “4% rule”')}):</strong> you pick a percentage; year-one draw = that % of the pot at retirement, then held constant in real terms for life. Simple and well-known, but it ignores how big the pot needs to last — too high a rate can deplete early (you'll see a depletion warning), too low leaves money behind. The Monte Carlo readout shows the <strong>highest rate that survived 90% of simulated paths</strong> for comparison — a model read, not a guarantee.</p>`,
    link: 'https://en.wikipedia.org/wiki/Trinity_study',
    linkText: 'The 4% rule / Trinity study',
  },
  withdrawalStrategy: {
    title: 'Withdrawal sequencing',
    body:
      '<p>Which product the monthly draw comes from. Three strategies: <strong>pro-rata</strong> (every product gives the same share), <strong>taxable → tax-deferred → tax-free</strong> (standard advisor heuristic), and <strong>lowest-tax bucket first</strong>.</p>' +
      `<p>The ${gl('pmt')} formula sizes the monthly draw from the balance-weighted retirement return. Sequencing can leave that assumption slightly stale — if the remaining portfolio ends up more equity-heavy than at retirement, the realised return is higher and the plan over-shoots life expectancy; the opposite leaves a depletion-age warning on the dashboard.</p>` +
      '<p><strong>Lowest-tax-first is counter-intuitive:</strong> draining 0%-tax products first lets the high-tax product compound across all retirement years, so more cumulative money flows through the taxed bucket — usually a <em>higher</em> lifetime tax bill than pro-rata. Choose <strong>taxable → tax-deferred → tax-free</strong> if minimising lifetime tax is your goal.</p>',
  },
} satisfies Record<string, InfoContent>
