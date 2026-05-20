---
name: Financial Model Critique
overview: 'Expert review of the generic projection engine (`calc.ts`, `monteCarlo.ts`, inflation/returns helpers) and Visuals/Dashboard insights, using Czech Republic as the reference product set. Findings are grouped by severity: material errors, outdated practice, low-value visuals, and recommended upgrades.'
todos:
  - id: fix-compounding-copy
    content: Align INFO/Assumptions with annual accumulation OR implement monthly accum in simulate/MC
    status: pending
  - id: post-retire-mc
    content: Extend MC (or add SWR success metric) through drawdown with sequence-of-returns
    status: pending
  - id: real-mode-convention
    content: Unify state pension + private income real/nominal semantics in summary and gauges
    status: pending
  - id: needs-based-adequacy
    content: Wire necessaryExpenses into replacement/adequacy; consolidate dual gauges
    status: pending
  - id: cz-tax-contribs
    content: Model 48k shared deduction cap + optional employer DIP; enforce stavební annual subsidy cap
    status: pending
  - id: chart-dedup
    content: Reduce pie/Sankey/FV redundancy; fix findBestProduct metric; sort tornado by impact
    status: pending
isProject: false
---

# Financial planning model — comprehensive critique

This review covers the **generic** engine in `[src/lib/calc.ts](src/lib/calc.ts)`, `[src/lib/monteCarlo.ts](src/lib/monteCarlo.ts)`, `[src/lib/inflation.ts](src/lib/inflation.ts)`, `[src/lib/returns.ts](src/lib/returns.ts)`, and how Visuals/Dashboard present results. Country payroll is out of scope except where **Czech product rules** illustrate gaps (DPS subsidy, DIP/DPS 48k deduction cap, stavební annual subsidy).

```mermaid
flowchart TB
  subgraph inputs [User inputs]
    Age[Age / retire / lifeExp]
    Products[Per-product monthly + return]
    Inf[Inflation + optional AR1]
    StatePension[State pension]
  end
  subgraph det [Deterministic path]
    Sim[simulate: multi-pot annual accum]
    Draw[monthly drawdown amortization]
    Sum[summary + pick real/nominal]
  end
  subgraph mc [Monte Carlo]
    Pool[Single pooled balance]
    PreRet[Accumulation only to retireAge]
  end
  inputs --> Sim --> Draw --> Sum
  inputs --> Pool --> PreRet
  Sum --> KPIs[Dashboard KPIs + most charts]
  PreRet --> Fan[MC fan chart]
```

---

## 1. Outright wrong or materially misleading (highest priority)

### 1.1 Documented compounding does not match the engine (accumulation)

`[INFO.returnRate](src/lib/info.ts)` and the simulations blurb say returns **compound monthly** until retirement. **Accumulation** in `simulate()` and `runMonteCarlo()` uses **one annual step** per year: `balance × (1 + r) + annualContributionLump`. Only **drawdown** compounds monthly (intentionally, per comment in `calc.ts`).

**Why it matters:** For a 30-year horizon and 7% return, annual lump-sum compounding vs monthly DCA can shift the retirement pot by **several percent to low double digits** depending on contribution timing. Users reading the info popover believe a more precise model than they get. `[AssumptionsView](src/views/AssumptionsView.tsx)` correctly says “year after year” but does not call out the monthly/annual mismatch with `INFO`.

**Fix direction:** Either implement monthly accumulation (12 sub-steps) or correct all user-facing copy to “annual compounding with year-end contributions.”

### 1.2 Monte Carlo does not cover retirement risk — but is sold as market stress

`runMonteCarlo()` stops at `**retireAge`** (`[monteCarlo.ts](src/lib/monteCarlo.ts)` L84–165). There is **no\*\* sequence-of-returns risk, withdrawal stress, or post-retirement return volatility.

**Why it matters:** For a layperson, the MC fan answers “what if markets misbehave?” — the period where that question matters most is **the first 5–10 years of drawdown**, not only accumulation. Headline KPIs and replacement gauge use **deterministic** drawdown only. This is the largest **conceptual** gap versus modern retirement planning.

### 1.3 Fixed draw set once at retirement — hides ruin and false precision

At `retireAge`, `plannedMonthlyDraw = monthlyDraw(portfolio, retirementReturn, yearsInRet)` is computed **once** and never revised (`[calc.ts](src/lib/calc.ts)` L205–220). The loop then applies that gross draw every month until `lifeExp`, clamping negative pots to zero.

**Why it matters:**

- If realized returns < `retirementReturn`, the user **runs out before `lifeExp`** while the UI still showed a smooth path built on the assumption.
- If returns are higher, they **leave a large legacy** while the gauge implied “exactly enough.”
- Real plans use dynamic spending, cash buffers, or probability of success — not a single amortization to a fixed age.

The model **mathematically** depletes on the assumed return path; it does **not** model planning under uncertainty. That is misleading if presented as “your retirement income” without a heavy caveat (partially in Assumptions, not on the gauge).

### 1.4 Monte Carlo geometry ≠ deterministic geometry

| Aspect        | Deterministic `simulate`          | `runMonteCarlo`                              |
| ------------- | --------------------------------- | -------------------------------------------- |
| Pots          | Per-product balances              | **Single pooled** balance                    |
| Returns       | Per-product `effectiveReturnRate` | **One** draw: weighted avg + noise           |
| Steps         | Annual accum / monthly draw       | **Annual only**                              |
| Horizon       | Through `lifeExp`                 | **Through `retireAge` only**                 |
| Tax / bonuses | Per-product bonuses in accum      | Bonuses in contributions; **no** product tax |

The dashed “Deterministic” line on the MC chart comes from `**summary.series` (multi-pot)** deflated with `[cumulativeInflationFactor](src/lib/inflation.ts)` (`[monteCarlo.ts` chart option](src/components/charts/chartOptions/monteCarlo.ts)), while MC bands use **path-specific** deflators when AR(1) inflation is on. **Median MC ≠ deterministic line\*\* even with σ=0 — different models, not sampling noise.

**Layperson risk:** “Why doesn’t the fan hug my dashboard number?” — because they are different machines.

### 1.5 Real-mode income semantics are inconsistent (KPI bug risk)

In `summary()` (`[calc.ts](src/lib/calc.ts)` L252–255):

- Private draw: `afterTaxReal = afterTaxNom / inflMult` (income expressed in **today’s money at retirement**).
- State: `stateReal = s.statePension` (**unchanged** slider value).
- `totalMonthlyReal = afterTaxReal + statePension`.

So “total monthly in real mode” **mixes two bases**. Replacement ratio in real mode uses this mix (`[retirementIncomeForRatio](src/lib/calc.ts)` L279–280). If the user enters state pension as “today’s money,” adding it to deflated private income **without** the same convention is inconsistent; if they enter “future nominal,” real mode **understates** state value.

**Fix direction:** One explicit convention everywhere: “all inputs in today’s money” or “all at retirement nominal, then deflate.”

### 1.6 Czech tax advantages on contributions are largely absent from wealth buildup

Czech profile includes **DIP, DPS, životní pojištění** with shared **48 000 Kč/yr** deduction (`[cz.tsx](src/lib/countries/cz.tsx)`). The engine adds **state bonuses** (DPS, stavební) into pots but does **not**:

- Reduce taxable income during working years,
- Model the shared deduction cap across products,
- Model employer DIP contributions,
- Model repayment of deductions on early exit.

Withdrawal tax is a **flat % on each product’s share of gross draw** at summary time only — reasonable for 0%-bucket products, weak for deposits (15% on interest vs 15% on draw share) and wrong for progressive PIT on pension income.

**Czech example:** A user maxing DPS+DIP for the deduction can materially increase **investable surplus**; the app overstates required monthly savings vs a tax-aware plan.

### 1.7 `findBestProduct` can rank the wrong product

`[findBestProduct.ts](src/components/charts/chartOptions/findBestProduct.ts)`: `fv / (monthly × 12 × yearsToRetire)` ignores **bonuses** (DPS +340 Kč), **different horizons**, **tax at withdrawal**, and uses **linear** invested denominator vs actual compounding path.

**Czech example:** DPS with state bonus can lose to “Stocks” on ratio despite being better **after subsidy** for the same out-of-pocket monthly.

### 1.8 Stavební spoření bonus can exceed the statutory annual subsidy

Bonus = `min(83, monthly × 0.05)` per month (`[cz.tsx](src/lib/countries/cz.tsx)`) caps monthly subsidy but **not** annual deposits above 20 000 Kč/yr. A user entering 3 000 Kč/mo gets ~996 Kč/yr subsidy in the model vs **1 000 Kč/yr** legal max on eligible deposits.

### 1.9 Equity volatility proxy is not equity exposure

`equityShareProxy` = share of contributions in the product with the **highest `defaultReturnRate`** (`[monteCarlo.ts](src/lib/monteCarlo.ts)` L66–79). For CZ defaults, that is **Stocks** — OK by accident — but a user overweighting **DIP** (6%) vs **DPS** (4%) while holding few stocks gets **misleading σ**.

---

## 2. Correct but outdated vs modern financial planning

These are **internally consistent** simplifications that educated users and advisors would flag as pre-2010s retail logic rather than current practice.

| Topic                  | Current approach                                                                                               | Modern practice                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Spending target**    | Replacement % of **net salary** (`[replacementGauge](src/components/charts/chartOptions/replacementGauge.ts)`) | **Needs-based** target: retirement expenses (often 70–100% of _spending_, not income); `necessaryExpenses` exists but is **not** in adequacy KPIs |
| **Longevity**          | Plan to exact `lifeExp`; balance → 0                                                                           | Plan to **90/95+**, joint mortality, or % survival; buffer for longevity risk                                                                     |
| **Withdrawal rule**    | Amortize to fixed horizon at fixed return                                                                      | **Guardrails**, Guyton-Klinger, RMD-style, or **SWR with success rate** (e.g. 3.5–4.5% of _initial_ pot, adjusted)                                |
| **Returns**            | Fixed user scalar per product; MC Normal i.i.d.                                                                | Expected return **minus fees**; fat tails; regime/crisis correlation; **glide path** by age (mentioned in glossary, not implemented)              |
| **Risk communication** | Single deterministic income number                                                                             | **Probability of success**, shortfall risk, “floor vs upside”                                                                                     |
| **Human capital**      | Flat salary ± inflation                                                                                        | Career ramp, part-time, sabbaticals, unemployment                                                                                                 |
| **State pension**      | User scalar × inflation                                                                                        | Earnings record, early/late claiming, reform scenarios                                                                                            |
| **Product choice**     | Manual sliders                                                                                                 | **Tax-location** and **deduction-cap optimization** (especially CZ 48k basket)                                                                    |
| **Inflation**          | One CPI rate (+ optional AR(1))                                                                                | Healthcare/housing wedge; real spending drift                                                                                                     |

The app is honest in `[AssumptionsView](src/views/AssumptionsView.tsx)` about many of these (no glide path, no annuity purchase, snapshot model). The gap is between **disclosed limitations** and **charts that still feel like definitive answers** (gauges, KPI totals).

---

## 3. Correct but low added value / better ways to show the insight

| Visual / metric                                           | Issue                                                                                                                                                                                                                      | Better approach                                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Contributions pie** + **Sankey** + **Compare products** | Same allocation story three times                                                                                                                                                                                          | One interactive “where money goes” + link to tax/bonus impact                            |
| **Retirement FV pie** + **Dashboard product bars**        | Duplicate `fvByProduct`                                                                                                                                                                                                    | Keep one; add “% from growth vs contributions” (wedge already does globally)             |
| **Stacked portfolio** + **Compound wedge** + **MC fan**   | Three time-series wealth views                                                                                                                                                                                             | Default pair: **stacked (detail)** + **MC or wedge (insight)**; hide third behind toggle |
| **Replacement gauge** + **Living standards gauge**        | Both answer “enough?”; living bands are **generic country tiers** (`[livingStandardGauge.ts](src/components/charts/chartOptions/livingStandardGauge.ts)`), default CZ `necessaryExpenses` equals `modest` band — redundant | **One adequacy card**: income vs **user necessary expenses** + optional benchmark band   |
| **Life roadmap**                                          | Qualitative duplicate of stacked chart phases                                                                                                                                                                              | Merge milestone markers into stacked chart                                               |
| **Income waterfall**                                      | Useful decomposition                                                                                                                                                                                                       | Keep; ensure labels match real vs nominal convention                                     |
| **Tornado**                                               | Fixed row order; impact not ranked                                                                                                                                                                                         | Sort by absolute Δ; add “months of expenses funded” metric                               |
| **MC median vs deterministic**                            | Compared on one chart though models differ                                                                                                                                                                                 | Footnote + “same-engine deterministic” line from pooled MC without noise                 |
| **Dashboard “best product”**                              | Misleading ratio (§1.7)                                                                                                                                                                                                    | “Highest FV per Kč **out of pocket**” including bonuses and tax                          |

`**necessaryExpenses`:** Only used in sidebar budget check (`[InputsPanel.tsx](src/components/inputs/InputsPanel.tsx)`) — **not** in any chart despite `INFO.necessary` promising a sanity check. High-value fix: **coverage ratio\*\* = retirement total / necessaryExpenses.

---

## 4. Future improvements (modelling, products, charts)

### 4.1 Modelling (priority order for “better than toy”)

1. **Post-retirement Monte Carlo** — joint or nested: accumulation paths × withdrawal paths; report **probability of ruin** and **median sustainable spend**.
2. **Unified compounding** — monthly (or mid-year) contributions in accum; align MC and `simulate` structure (multi-pot or documented pooled surrogate).
3. **Needs-based target** — retirement income vs `necessaryExpenses` × (1 + healthcare wedge); FI number = 25× annual expenses as optional benchmark.
4. **CZ tax module (generic hook)** — annual deduction cap allocator across DIP/DPS/insurance; optional employer match; separate accum return **after** marginal tax saved (even stylized).
5. **Dynamic spending** — preset: fixed real, % of remaining, guardrails (cap cuts at −10% real).
6. **Longevity stress** — slider “plan to age” vs “expected”; show legacy or shortfall.
7. **Glide path** — age-based mix → blended return (no need for full MPT).
8. **Fees** — bps drag per product (especially životní pojištění).
9. **Enforce product caps** — stavební 20k/yr deposit, DPS bands, 48k shared cap.
10. **Safe withdrawal reference** — show 3.5% / 4% of pot vs model amortization (educational contrast).

### 4.2 Missing product / account types (CZ-focused examples)

- **Transformed pension funds** (důchodové fondy) vs DPS — different fee/return profiles.
- **Employer pension** (third pillar via employer).
- **Real estate** (primary home equity, rental) — often larger than financial portfolio for CZ households.
- **Cash / emergency fund** with 0% real drag explicitly.
- **II. pillar** (if modelling full retirement stack, not only III pillar products).

### 4.3 Charts and insights worth adding

| Insight                                 | Description                                                  |
| --------------------------------------- | ------------------------------------------------------------ |
| **Retirement readiness score**          | % of expenses covered; traffic light                         |
| **FI timeline**                         | Years to cover expenses at current savings rate              |
| **Out-of-pocket vs gross contribution** | DPS/DIP/stavební: what you pay vs what lands in pot          |
| **Tax saved over career**               | Stylized cumulative from deductions                          |
| **Drawdown fan through life**           | Balance paths post-retire (p10/p50/p90)                      |
| **Contribution optimizer**              | “Move 500 Kč from deposits to DPS” marginal FV               |
| **Sensitivity to retire age**           | Already partial in tornado; surface as simple slider insight |
| **Legacy vs ruin tradeoff**             | At lifeExp 80 vs 90                                          |

### 4.4 Layperson UX (without full i18n)

- **One money story per tab**: Dashboard = “how much per month”; Visuals = “how risky”; Assumptions = “what we assume.”
- **Glossary-linked tooltips** on every KPI defining real/nominal and state-pension convention.
- **Explicit “this is not your bank statement”** on MC when crisis off.
- Replace **replacement %** label with **“Covers X% of your monthly needs”** when `necessaryExpenses` wired in.

---

## 5. What the model does well (keep)

- **Monthly drawdown compounding** for amortization — correct choice vs annual withdrawal shortcut.
- **Separate pots** with product returns and FX blend (`[returns.ts](src/lib/returns.ts)`).
- **Inflation-linked contributions** with clear toggle.
- **Real mode as display layer** (`pick`) — efficient, but conventions must be fixed (§1.5).
- **AR(1) inflation in MC** + conservative μ+0.5σ on deterministic path — reasonable first stochastic step.
- **Crisis presets** — good pedagogy for non-normal years.
- **AssumptionsView** — unusually honest limitations for an educational app.
- **CZ bonuses** (DPS, stavební) in accumulation — right idea; needs annual caps and tax symmetry.

---

## 6. Suggested remediation roadmap (if you implement later)

**Phase A (trust):** Fix copy vs annual accum; fix real/nominal state pension convention; MC footnote + optional pooled deterministic overlay; wire `necessaryExpenses` to one adequacy metric.

**Phase B (risk):** Post-retirement MC or SWR success rate; dynamic spending preset; longevity buffer age.

**Phase C (CZ depth):** 48k deduction optimizer; annual stavební cap; employer DIP.

**Phase D (UX):** Consolidate redundant charts; sort tornado; replace `findBestProduct` metric.

---

## Czech numeric sanity check (defaults)

With `[defaultState('cz')](src/lib/calc.ts)`: age 20 → retire 53 → life 80, ~10% of net to products, state pension 21k, inflation 2.4%. The engine produces a coherent **internal** story. The critique is not “math is broken” but **(a)** mismatches between engines and docs, **(b)** retirement phase treated as deterministic while accumulation is partially stochastic, and **(c)** tax and spending targets that understates what a CZ-focused planner would optimize.

No code changes in this review — implementation can follow Phase A→D by priority.
