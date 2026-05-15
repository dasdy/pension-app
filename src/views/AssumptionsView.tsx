/**
 * Methodology notes aligned with assumptions-sample.txt from a neighboring app,
 * filtered to what actually applies to this calculator (Czech pension products, single person).
 */
export function AssumptionsView() {
  return (
    <div className="view-wrap view-assumptions">
      <header className="assumptions-lead">
        <h1 className="assumptions-title">Modelling assumptions</h1>
        <p className="assumptions-intro">
          What this app does and does not assume about your retirement. UK-specific points from
          the source list (e.g. PLSA living standards, two-person household, UK State Pension rules)
          are omitted here because they do not describe this model.
        </p>
      </header>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Household and living costs</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          From fixed tiers / rent paths style assumptions
        </p>
        <ul className="assumptions-list">
          <li>
            Living costs are not government “retirement standards” tiers. You set a single monthly
            necessary-expenses figure (rent, food, bills) as a sanity check against your net salary
            and investment rate. We do not model separate housing tenure, moving, or rent rising
            faster than your general inflation assumption.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">State pension and other income</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          From State Pension / DB lines, adapted for ČSSZ-style input
        </p>
        <ul className="assumptions-list">
          <li>
            You enter an estimated monthly old-age pension in today’s Kč. The model scales that
            amount to retirement using your <strong>inflation</strong> assumption only. It does
            not simulate future changes to Czech benefit law, valorisation rules, or political
            adjustments beyond that single rate.
          </li>
          <li>
            There is no separate stream for a workplace <strong>defined-benefit</strong> pension.
            If you have one, include it in the monthly figure you believe you will receive or fold it
            into how you size your own contributions.
          </li>
          <li>
            The model does <strong>not</strong> validate ČSSZ eligibility (qualifying years,
            early retirement, partial entitlement). The state pension field is whatever benefit you
            choose to assume at retirement.
          </li>
          <li>
            Product-level deduction caps and tax rules (e.g. the shared 48&nbsp;000&nbsp;Kč/year
            deduction bucket for DIP, DPS, and life insurance) are explained in the UI notes. They are{' '}
            <strong>not</strong> enforced in the projection math—you remain responsible for staying
            within real limits.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">
          Investment returns and inflation
        </h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          From fixed-rate / sequence-risk assumptions
        </p>
        <ul className="assumptions-list">
          <li>
            During working life, each product uses a <strong>single fixed annual return</strong>{' '}
            that compounds year after year. The main dashboard path is deterministic; the Visuals tab
            can run a <strong>Monte Carlo</strong> exercise on a simplified combined balance with
            random yearly returns (see the simulations info popover)—that still does not capture
            every real-world path dependency or sequence-of-returns detail in the headline numbers.
          </li>
          <li>
            After retirement, <strong>return during retirement</strong> is one annual rate applied
            consistently while you draw down. There is no built-in glide path that automatically
            shifts from equities to bonds over time—you choose a conservative or aggressive rate to
            reflect how you invest in drawdown.
          </li>
          <li>
            <strong>Inflation</strong> is a single annual rate. We do not model different inflation
            rates for rent, healthcare, care costs, or food versus the general consumer basket.
          </li>
          <li>
            In <strong>real (today’s Kč)</strong> mode, balances and draws are deflated using that
            inflation series. The state pension input is already in today’s money in that mode;
            in nominal mode, the pension is escalated to retirement by the same inflation factor—in
            line with treating your long-run inflation assumption as the pension escalator, not a year
            by year ČSSZ revaluation model.
          </li>
          <li>
            Drawdown uses a level monthly annuity-style withdrawal: the portfolio at retirement is
            converted to a steady monthly payment via standard amortisation maths, and remaining
            balances earn the retirement return each period. That assumes smooth draws and steady
            returns, not lumpy spending or cash buffers earning zero.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Tax</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          Flat pot tax / ISA vs pension replaced with this app&apos;s simplification
        </p>
        <ul className="assumptions-list">
          <li>
            Withdrawals are <strong>not</strong> run through a full Czech income-tax calculation.
            Each product has a <strong>withdrawal tax</strong> percentage applied to its share of
            the gross monthly draw. That approximates rules like the stocks time test or
            withholding on deposits, but not progressive brackets, solidarity tax, or interaction
            with other income.
          </li>
          <li>
            Working-life net salary uses a simplified Czech schedule (social, health, 15%/23% bands,
            taxpayer credit) — not every edge case.
          </li>
          <li>
            Each product’s withdrawal tax rate is held <strong>constant</strong> across retirement;
            we do not project future tax law or changes in your other income.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Contributions and balances</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          From monthly savings / pooled savings assumptions
        </p>
        <ul className="assumptions-list">
          <li>
            Monthly contribution inputs are interpreted as nominal Kč. Both checkboxes live under{' '}
            <strong>About you</strong>. By default, <strong>Grow contributions with inflation</strong> is
            on — totals step up each year at your inflation rate while sliders show starting monthlies.
            Uncheck for flat nominal contributions every month until retirement—no gaps, career breaks,
            or contribution holidays in either mode.
          </li>
          <li>
            Gross salary is used for net pay and benchmarking. Unless you turn off{' '}
            <strong>Show salary rising with inflation</strong> (defaults on under About you),
            nominal-mode replacement compares retirement income to a net salary escalated toward
            retirement like general inflation. Turn it off for a{' '}
            <strong>flat nominal</strong> net salary benchmark. This toggle does not change contribution
            or portfolio simulation — it only adjusts salary paths shown in visuals and replacement
            math in nominal mode.
          </li>
          <li>
            State top-ups on DPS (within the modelled bonus rules) and stavební spoření subsidies
            feed into effective contributions where the calculator adds them. Employer-paid amounts
            (e.g. some DIP top-ups) are not automatically added unless you reflect them in your
            monthly figures.
          </li>
          <li>
            All product pots belong to one plan. They grow at the return you assign per product, and
            at retirement the portfolio is treated as a single pool for sizing the annuity-style
            draw, with tax taken product by product on each product’s share.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">General limitations</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          From snapshot / benefits / drawdown / legacy assumptions
        </p>
        <ul className="assumptions-list">
          <li>
            You type <strong>current age</strong> directly. The app does not derive age from a birth
            date, so there is no automatic “birthday this year” off-by-one—but your estimate is only
            as accurate as the number you enter.
          </li>
          <li>
            <strong>Retirement age</strong> is an input. We do not compute statutory old-age pension
            age from your month and year of birth.
          </li>
          <li>
            The projection is a <strong>snapshot</strong> from today’s sliders. It does not model
            future life events such as buying a home, children, inheritance, divorce, or changing
            jobs.
          </li>
          <li>
            Means-tested or housing-related benefits that might support lower-income retirees in
            practice are <strong>not</strong> modelled.
          </li>
          <li>
            There is no <strong>annuity purchase</strong> option—only drawing the invested balance
            over life with fixed return assumptions.
          </li>
          <li>
            The retirement return assumes the <strong>remaining portfolio stays invested</strong> at
            that rate. Holding large cash reserves at negligible return would reduce sustainable
            income versus the headline result.
          </li>
          <li>
            <strong>Inheritance tax</strong> and bequests are out of scope. The tool targets how
            much you might need to spend from your pot while alive, not what passes to heirs.
          </li>
        </ul>
      </section>

      <div className="note-callout">
        These are projections for education and planning, not financial, tax, or legal advice.
      </div>
    </div>
  )
}
