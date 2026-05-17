import { GlossaryLink } from '../components/GlossaryLink'
import { getCountry } from '../lib/countries'
import {
  GENERAL_DATA_SOURCES,
  getDataSourcesFor,
  type DataSourceCategory,
} from '../lib/countries/dataSources'
import { useAppStore } from '../store/useAppStore'

/**
 * Modelling-assumption notes. The structural sections (returns, inflation, tax model,
 * contributions, general limitations) apply to every country; the small "country-specific notes"
 * panel adapts to the active profile so labels (state-pension provider, currency, product set)
 * read correctly when the user switches countries.
 */
export function AssumptionsView() {
  const countryId = useAppStore((s) => s.countryId)
  const country = getCountry(countryId)
  const symbol = country.currency.symbol
  const provider = country.statePensionProvider
  const countrySources = getDataSourcesFor(countryId)

  return (
    <div className="view-wrap view-scroll view-assumptions">
      <div className="assumptions-inner">
      <header className="assumptions-lead">
        <h1 className="assumptions-title">Modelling assumptions</h1>
        <p className="assumptions-intro">
          What this app does and does not assume about your retirement. The general sections below
          apply regardless of country; the country-specific notes panel calls out anything that's
          particular to <strong>{country.name}</strong>.
        </p>
      </header>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Country-specific notes</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          Active country: <strong>{country.name}</strong> ({symbol})
        </p>
        <ul className="assumptions-list">
          <li>
            All money on this page is in <strong>{symbol}</strong>. The country dropdown in the
            header swaps the entire product set, payroll model, default values, and currency. Your
            edits for each country are saved separately, so switching back restores prior inputs.
          </li>
          <li>
            <strong>State pension</strong> is provided by <strong>{provider}</strong>. The single
            monthly figure you enter is grown to retirement by your inflation assumption; we do not
            model future changes to benefit law, valorisation rules, or political adjustments.
          </li>
          <li>
            <strong>Available products</strong>:{' '}
            {country.products.map((p, i) => (
              <span key={p.key}>
                <strong>{p.name}</strong>
                {i < country.products.length - 1 ? ', ' : ''}
              </span>
            ))}
            . Each product carries its own default contribution, return, withholding tax, and (where
            applicable) state-bonus formula — see the info popovers next to each row in the inputs
            panel for the exact rule.
          </li>
          <li>
            Product-level deduction <GlossaryLink term="cap">caps</GlossaryLink> and tax rules are
            explained in the UI notes. They are{' '}
            <strong>not</strong> enforced in the projection math — you remain responsible for
            staying within real limits.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Recommended data sources</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          Where the bundled defaults for <strong>{country.name}</strong> come from, and where to
          check for fresher figures. Sources may move or change their URLs over time.
        </p>

        {countrySources.length > 0 ? (
          <DataSourceGroups categories={countrySources} />
        ) : (
          <p className="chart-card-sub" style={{ marginBottom: 14 }}>
            No curated country-specific sources yet — use the general references below.
          </p>
        )}

        <h3 className="assumptions-sources-cross-title">Cross-country references</h3>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          Comparable datasets across countries — useful for sanity-checking inputs against
          international benchmarks.
        </p>
        <DataSourceGroups categories={GENERAL_DATA_SOURCES} />
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Household and living costs</h2>
        <ul className="assumptions-list">
          <li>
            Living costs are not government "retirement standards" tiers. You set a single monthly
            necessary-expenses figure (rent, food, bills) as a sanity check against your net salary
            and investment rate. We do not model separate housing tenure, moving, or rent rising
            faster than your general inflation assumption.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">
          Investment returns and inflation
        </h2>
        <ul className="assumptions-list">
          <li>
            Some products (e.g. foreign brokerage in Ukraine) support{' '}
            <strong>
              <GlossaryLink term="fx">FX</GlossaryLink>-adjusted returns
            </strong>
            : you enter a foreign-currency asset return and UAH/USD drift (linked to your inflation
            slider by default). The engine uses nominal ₴ return (1 + asset) × (1 +{' '}
            <GlossaryLink term="fx">FX</GlossaryLink>) − 1. Other
            products use a single fixed annual return you enter directly.
          </li>
          <li>
            During working life, each product&apos;s return compounds year after year at that
            effective rate. The main dashboard path is deterministic; the Visuals tab
            can run a <strong><GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink></strong>{' '}
            exercise on a simplified combined balance with
            random yearly returns (see the simulations info popover) — that still does not capture
            every real-world path dependency or sequence-of-returns detail in the headline numbers.
          </li>
          <li>
            After retirement, <strong>return during retirement</strong> is one annual rate applied
            consistently while you draw down. There is no built-in{' '}
            <GlossaryLink term="glidepath">glide path</GlossaryLink> that automatically
            shifts from equities to bonds over time — you choose a conservative or aggressive rate to
            reflect how you invest in drawdown.
          </li>
          <li>
            <strong>Inflation</strong> is a single annual rate (your slider). We do not model different
            inflation rates for rent, healthcare, care costs, or food versus the general consumer basket.
            In Inputs §5 you can turn on{' '}
            <strong>
              Model inflation volatility (<GlossaryLink term="ar1">AR(1)</GlossaryLink>)
            </strong>
            : <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink> then randomises yearly
            inflation around that mean; deterministic Dashboard and chart paths use a conservative rate
            (mean + half the country&apos;s <GlossaryLink term="sigma">σ</GlossaryLink>). With volatility
            off, the slider rate applies everywhere including{' '}
            <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink>.
          </li>
          <li>
            In <strong>real (today's {symbol})</strong> mode, balances and draws are deflated using
            that inflation series (conservative compounding when volatility is on). The state pension input
            is already in today's money in that mode; in nominal mode, the pension is escalated to
            retirement by the same inflation factor.
          </li>
          <li>
            Drawdown uses a level monthly <GlossaryLink term="annuity">annuity-style</GlossaryLink>{' '}
            withdrawal: the portfolio at retirement is
            converted to a steady monthly payment via standard amortisation maths, and remaining
            balances earn the retirement return each period. That assumes smooth draws and steady
            returns, not lumpy spending or cash buffers earning zero.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Tax</h2>
        <ul className="assumptions-list">
          <li>
            Withdrawals are <strong>not</strong> run through a full income-tax calculation. Each
            product has a <strong>withdrawal tax</strong> percentage applied to its share of the
            gross monthly draw. That approximates rules like equity time tests, deposit
            withholding, or 25%-tax-free lump-sum pension rules, but not progressive brackets or
            interaction with other income.
          </li>
          <li>
            Working-life net salary uses a simplified {country.name} payroll schedule
            ({country.payrollBreakdownNote}). Not every edge case is covered.
          </li>
          <li>
            Each product's withdrawal tax rate is held <strong>constant</strong> across retirement;
            we do not project future tax law or changes in your other income.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Contributions and balances</h2>
        <ul className="assumptions-list">
          <li>
            Monthly contribution inputs are interpreted as nominal {symbol}. Both checkboxes live
            under <strong>About you</strong>. By default, <strong>Grow contributions with
            inflation</strong> is on — totals step up each year at your inflation rate while
            sliders show starting monthlies. Uncheck for flat nominal contributions every month
            until retirement — no gaps, career breaks, or contribution holidays in either mode.
          </li>
          <li>
            Gross salary is used for net pay and benchmarking. Unless you turn off{' '}
            <strong>Show salary rising with inflation</strong> (defaults on under About you),
            nominal-mode replacement compares retirement income to a net salary escalated toward
            retirement like general inflation. This toggle does not change contribution or
            portfolio simulation — it only adjusts salary paths shown in visuals and replacement
            math in nominal mode.
          </li>
          <li>
            Product state subsidies and employer matches (where the active country profile defines
            them) are added on top of your monthly figure. Any <GlossaryLink term="cap">caps</GlossaryLink>{' '}
            or thresholds are encoded in
            the product's bonus formula — see the product's info popover for the rule.
          </li>
          <li>
            All product pots belong to one plan. They grow at the return you assign per product,
            and at retirement the portfolio is treated as a single pool for sizing the
            <GlossaryLink term="annuity">annuity-style</GlossaryLink> draw, with tax taken product by
            product on each product&apos;s share.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">General limitations</h2>
        <ul className="assumptions-list">
          <li>
            You type <strong>current age</strong> directly. The app does not derive age from a
            birth date, so there is no automatic "birthday this year" off-by-one — but your
            estimate is only as accurate as the number you enter.
          </li>
          <li>
            <strong>Retirement age</strong> is an input. We do not compute statutory old-age
            pension age from your month and year of birth.
          </li>
          <li>
            The projection is a <strong>snapshot</strong> from today's sliders. It does not model
            future life events such as buying a home, children, inheritance, divorce, or changing
            jobs.
          </li>
          <li>
            Means-tested or housing-related benefits that might support lower-income retirees in
            practice are <strong>not</strong> modelled.
          </li>
          <li>
            There is no <strong>annuity purchase</strong> option — only drawing the invested
            balance over life with fixed return assumptions.
          </li>
          <li>
            The retirement return assumes the <strong>remaining portfolio stays invested</strong>{' '}
            at that rate. Holding large cash reserves at negligible return would reduce
            sustainable income versus the headline result.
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
    </div>
  )
}

function DataSourceGroups({ categories }: { categories: DataSourceCategory[] }) {
  return (
    <div className="assumptions-sources">
      {categories.map((cat) => (
        <div key={cat.title} className="assumptions-sources-group">
          <h4 className="assumptions-sources-group-title">{cat.title}</h4>
          <ul className="assumptions-list">
            {cat.sources.map((src) => (
              <li key={src.url}>
                <a
                  className="assumptions-source-link"
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {src.label}
                </a>
                {src.note ? (
                  <div className="assumptions-source-note">{src.note}</div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
