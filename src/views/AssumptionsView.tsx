import { GlossaryHtml } from '../components/GlossaryHtml'
import { GlossaryLink } from '../components/GlossaryLink'
import { getCountry } from '../lib/countries'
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

  return (
    <main id="main-content" className="view-wrap view-scroll view-assumptions">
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
              <strong>State pension</strong> (your{' '}
              {country.id === 'ca' ? (
                <>
                  <GlossaryLink term="cpp">CPP</GlossaryLink>
                  {' + '}
                  <GlossaryLink term="oas">OAS</GlossaryLink>
                </>
              ) : country.statePensionLabelGloss ? (
                <GlossaryLink term={country.statePensionLabelGloss}>
                  {country.statePensionLabel}
                </GlossaryLink>
              ) : (
                country.statePensionLabel
              )}
              ) is provided by{' '}
              {country.statePensionProviderGloss ? (
                <strong>
                  <GlossaryLink term={country.statePensionProviderGloss}>{provider}</GlossaryLink>
                </strong>
              ) : (
                <strong>{provider}</strong>
              )}
              . The single monthly figure you enter is grown to retirement by your inflation
              assumption; we do not model future changes to benefit law,{' '}
              <GlossaryLink term="valorisation">valorisation</GlossaryLink> rules, or political
              adjustments.
            </li>
            <li>
              <strong>Available products</strong>:{' '}
              {country.products.map((p, i) => (
                <span key={p.key}>
                  <strong>
                    {p.nameGloss ? (
                      <GlossaryLink term={p.nameGloss}>{p.name}</GlossaryLink>
                    ) : (
                      p.name
                    )}
                  </strong>
                  {i < country.products.length - 1 ? ', ' : ''}
                </span>
              ))}
              . Each product carries its own default contribution, return, withholding tax, and
              (where applicable) state-bonus formula — see the info popovers next to each row in the
              inputs panel for the exact rule.
            </li>
            <li>
              Product <GlossaryLink term="taxDeduction">tax deductions</GlossaryLink>,{' '}
              <GlossaryLink term="stateBonus">state bonuses</GlossaryLink>, and optional{' '}
              <GlossaryLink term="employerMatch">employer matches</GlossaryLink> are{' '}
              <strong>enforced in the projection</strong> when this country defines
              contribution-benefit rules (shared caps,{' '}
              <GlossaryLink term="marginalRate">marginal-rate</GlossaryLink> refunds reinvested into
              pots). Early-exit clawback of deductions, employer{' '}
              <GlossaryLink term="dip">DIP</GlossaryLink> contributions, and full{' '}
              <GlossaryLink term="progressiveBrackets">progressive</GlossaryLink>{' '}
              <GlossaryLink term="pit">PIT</GlossaryLink> on draws are still simplified.
            </li>
          </ul>
        </section>

        <section className="card card-pad-lg assumptions-section">
          <h2 className="chart-card-title assumptions-section-title">Household and living costs</h2>
          <ul className="assumptions-list">
            <li>
              Living costs are not government "retirement standards" tiers. You set a single monthly
              necessary-expenses figure (rent, food, bills) as a sanity check against your net
              salary and investment rate. We do not model separate housing tenure, moving, or rent
              rising faster than your general inflation assumption.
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
              : you enter a foreign-currency asset return and UAH/USD drift (linked to your
              inflation slider by default). The engine uses nominal ₴ return (1 + asset) × (1 +{' '}
              <GlossaryLink term="fx">FX</GlossaryLink>) − 1. Other products use a single fixed
              annual return you enter directly.
            </li>
            <li>
              All return sliders (per-product accumulation return and the retirement-phase return)
              are interpreted as <GlossaryLink term="nominal">nominal</GlossaryLink> rates — i.e.
              before inflation. Inflation is applied separately to deflate balances in real mode,
              escalate the state pension, and scale contributions when the inflation-link checkbox
              is on. If a source quotes a <em>real</em> return (e.g. &ldquo;global stocks ~5–7%
              real&rdquo;), gross it up before entering it here:{' '}
              <em>nominal ≈ (1 + real) × (1 + inflation) − 1</em>.
            </li>
            <li>
              During working life, each product&apos;s return compounds year after year at that
              effective rate. The main dashboard path is deterministic; the Visuals tab can run a{' '}
              <strong>
                <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink>
              </strong>{' '}
              exercise that adds random yearly shocks on top of those means — that still does not
              capture every real-world path dependency or{' '}
              <GlossaryLink term="sequenceOfReturns">sequence-of-returns</GlossaryLink> detail in
              the headline numbers.
            </li>
            <li>
              <strong>
                <GlossaryLink term="volatilityDrag">Volatility drag.</GlossaryLink>
              </strong>{' '}
              Bumpy returns compound to less than their simple average, so the deterministic
              dashboard grows each product a little slower than the return you enter: a fund
              averaging <em>μ</em> with year-to-year swings of{' '}
              <GlossaryLink term="sigma">σ</GlossaryLink> compounds at roughly <em>μ − σ²/2</em>{' '}
              (the geometric mean — e.g. a 7% fund with ~17% swings grows at about 5.6%). The σ
              comes from the same 3-factor mix the{' '}
              <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink> engine uses, so the
              deterministic line tracks the middle of the simulated range{' '}
              <strong>during accumulation</strong> rather than sitting above it. Monte Carlo itself
              needs no such haircut — its random draws produce the slower compounding on their own.
              This centring is an accumulation-phase property only: after retirement the two engines
              step differently (see the drawdown note below), so the dashed deterministic line is no
              longer centred in the fan and can sit slightly above the median.
            </li>
            <li>
              <strong>
                <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink> volatility
              </strong>{' '}
              uses a 3-factor model — equity, bonds, cash — with long-run realized annual{' '}
              <GlossaryLink term="sigma">σ</GlossaryLink> of ≈17% / 6% / 1% and cross-factor
              correlations of 0.15 (equity↔bonds), 0.00 (equity↔cash) and 0.40 (bonds↔cash). Those
              figures are derived from{' '}
              <a
                className="assumptions-source-link"
                href="https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                Damodaran&apos;s NYU Stern annual returns dataset
              </a>{' '}
              (S&amp;P 500, 10-year US Treasury, 3-month T-Bill since 1928). Each product is mapped
              to a factor mix (explicit per product, or inferred from its return slider), and yearly
              noise is drawn from those correlated factors. Product <em>means</em> stay anchored to
              your return sliders; only the variance and the diversification benefit are
              factor-driven. The figures are long-run averages, not regime-specific estimates — the
              equity↔bonds correlation in particular has swung between negative and ~+0.5 in recent
              decades.
            </li>
            <li>
              After retirement, <strong>return during retirement</strong> is one annual rate applied
              consistently while you <GlossaryLink term="drawdown">draw down</GlossaryLink>. There
              is no built-in <GlossaryLink term="glidepath">glide path</GlossaryLink> that
              automatically shifts from equities to bonds over time — you choose a conservative or
              aggressive rate to reflect how you invest in drawdown. One stepping caveat when you
              compare the two engines: the deterministic dashboard draws <strong>monthly</strong>{' '}
              (12 withdrawals a year), while{' '}
              <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink> draws{' '}
              <strong>annually</strong> (one withdrawal after a full year&apos;s growth) for speed.
              Because the Monte Carlo paths let the whole year&apos;s return compound before taking
              that year&apos;s draw, they credit a little extra growth and read{' '}
              <em>mildly optimistic</em> in the drawdown phase relative to the monthly engine —
              which is why the dashed deterministic line can sit slightly above the simulated median
              after retirement even though it is centred during accumulation.
            </li>
            <li>
              <strong>Inflation</strong> is a single annual rate (your slider). We do not model
              different inflation rates for rent, healthcare, care costs, or food versus the general
              consumer basket. In Inputs §5 you can turn on{' '}
              <strong>
                Model inflation volatility (<GlossaryLink term="ar1">AR(1)</GlossaryLink>)
              </strong>
              : <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink> then randomises yearly
              inflation around that mean; deterministic Dashboard and chart paths use a conservative
              rate (mean + half the country&apos;s <GlossaryLink term="sigma">σ</GlossaryLink>).
              With volatility off, the slider rate applies everywhere including{' '}
              <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink>.
            </li>
            <li>
              In <strong>real (today's {symbol})</strong> mode, balances and draws are deflated
              using that inflation series (conservative compounding when volatility is on). The
              state pension input is already in today's money in that mode; in nominal mode, the
              pension is escalated to retirement by the same inflation factor.
            </li>
            <li>
              <GlossaryLink term="drawdown">Drawdown</GlossaryLink> sizing is an assumption you
              choose in Inputs <strong>§5 Assumptions</strong>. The default{' '}
              <em>amortise to life expectancy</em> converts the portfolio at retirement into a
              steady real monthly payment via standard{' '}
              <GlossaryLink term="amortisation">amortisation</GlossaryLink> /{' '}
              <GlossaryLink term="pmt">PMT</GlossaryLink> maths so the{' '}
              <strong>deterministic projection</strong> spends the pot down to zero exactly by then.
              That exactness is a property of the single fixed return assumption: actual returns
              vary, so in practice — and in the{' '}
              <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink> paths — the pot can run out
              earlier or leave a balance (the survival curve and depletion-age readout on the
              Visuals tab show that spread). The alternative <em>fixed rate</em> draws a set % of
              the pot (the <GlossaryLink term="swr">4% rule</GlossaryLink>), which may deplete early
              or leave a bequest — the Monte Carlo card reports the max rate sustainable at 90%
              confidence. Either way remaining balances earn the retirement return each period; the
              model assumes smooth draws and steady returns, not lumpy spending or cash buffers
              earning zero.
            </li>
            <li>
              <strong>Withdrawal sequencing.</strong> Which product the monthly draw comes from is
              an <em>advanced</em> assumption — choose the strategy in Inputs{' '}
              <strong>§5 Assumptions</strong> (pro-rata, taxable-first, or lowest-tax-first). The
              choice changes the lifetime tax bill and can affect whether the portfolio lasts to
              life expectancy. See the (i) popover there for how{' '}
              <GlossaryLink term="pmt">PMT</GlossaryLink> sizing interacts with sequencing and why
              lowest-tax-first usually maximises lifetime tax.
            </li>
          </ul>
        </section>

        <section className="card card-pad-lg assumptions-section">
          <h2 className="chart-card-title assumptions-section-title">Tax</h2>
          <ul className="assumptions-list">
            <li>
              Withdrawals are <strong>not</strong> run through a full income-tax calculation. Each
              product has a <strong>withdrawal tax</strong> percentage that is applied to whatever
              that product contributes to the monthly draw under the chosen{' '}
              <strong>sequencing strategy</strong> (set in Inputs §5). That approximates rules like
              equity <GlossaryLink term="timeTest">time tests</GlossaryLink>, deposit{' '}
              <GlossaryLink term="withholdingTax">withholding</GlossaryLink>, or{' '}
              <GlossaryLink term="sipp">25%-tax-free lump-sum</GlossaryLink> pension rules, but not{' '}
              <GlossaryLink term="progressiveBrackets">progressive brackets</GlossaryLink> or
              interaction with other income. The realised effective tax rate is shown in the
              dashboard summary as the lifetime-weighted average.
            </li>
            {country.retirementTaxBrackets && (
              <li>
                <strong>{country.name} is an exception for tax-deferred withdrawals:</strong> they
                are taxed on a{' '}
                <GlossaryLink term="progressiveBrackets">progressive schedule</GlossaryLink> applied
                to each year&rsquo;s combined tax-deferred draw, with thresholds inflation-indexed
                so a level real income isn&rsquo;t dragged into higher bands over a long retirement.
                Sub-national tax (US state, Canadian provincial) and your state pension are excluded
                from this schedule; tax-free and taxable products still use their flat per-product
                rate.
              </li>
            )}
            <li>
              Working-life net salary uses a simplified {country.name} payroll schedule (
              <GlossaryHtml html={country.payrollBreakdownNote} />
              ). Not every edge case is covered.
              {country.subnationalNote && (
                <>
                  {' '}
                  <strong>{country.subnationalNote}</strong>
                </>
              )}
            </li>
            <li>
              Where a product's real tax treatment is complex, its single withdrawal-tax % is a
              deliberate <strong>blended stand-in</strong>, not a statutory calculation. For
              example, Germany's <GlossaryLink term="bav">bAV</GlossaryLink> payouts carry full{' '}
              <GlossaryLink term="gkv">KV</GlossaryLink>/
              <GlossaryLink term="pflegeversicherung">PV</GlossaryLink> social contributions on top
              of income tax (the{' '}
              <GlossaryLink term="doppelteVerbeitragung">doppelte Verbeitragung</GlossaryLink>),
              folded into one blended assumption; Portugal's{' '}
              <GlossaryLink term="irsJovem">IRS-Jovem</GlossaryLink> gives tiered, time-limited
              relief that the model flattens to a level rate. Each product's (i) popover states the
              blended figure it uses.
            </li>
            {country.taxModelNote && (
              <li>
                <GlossaryHtml html={country.taxModelNote} />
              </li>
            )}
            <li>
              Each product's withdrawal tax rate is held <strong>constant</strong> across
              retirement; we do not project future tax law or changes in your other income.
            </li>
          </ul>
        </section>

        <section className="card card-pad-lg assumptions-section">
          <h2 className="chart-card-title assumptions-section-title">Contributions and balances</h2>
          <ul className="assumptions-list">
            <li>
              Monthly contribution inputs are interpreted as nominal {symbol}. Both checkboxes live
              under <strong>About you</strong>. By default,{' '}
              <strong>Grow contributions with inflation</strong> is on — totals step up each year at
              your inflation rate while sliders show starting monthlies. Uncheck for flat nominal
              contributions every month until retirement — no gaps, career breaks, or contribution
              holidays in either mode.
            </li>
            <li>
              During working life the deterministic engine compounds each product{' '}
              <strong>once a year</strong> and adds that year&apos;s twelve contributions as a
              single <strong>end-of-year lump</strong> — so a given year&apos;s deposits earn no
              growth in the year they are paid in. This is deliberately conservative (it slightly{' '}
              <em>under</em>-states a real monthly-investing schedule rather than flattering it).
              Only the drawdown phase steps month-by-month.
            </li>
            <li>
              Gross salary is used for net pay and benchmarking. Unless you turn off{' '}
              <strong>Show salary rising with inflation</strong> (defaults on under About you),
              nominal-mode <GlossaryLink term="replacementRate">replacement</GlossaryLink> compares
              retirement income to a net salary escalated toward retirement like general inflation.
              This toggle does not change contribution or portfolio simulation — it only adjusts
              salary paths shown in visuals and{' '}
              <GlossaryLink term="replacementRate">replacement</GlossaryLink> math in nominal mode.
            </li>
            <li>
              Product state subsidies and employer matches (where the active country profile defines
              them) are added on top of your monthly figure. For countries with contribution-benefit
              rules, caps and thresholds are enforced in the engine; others use stylised{' '}
              <GlossaryLink term="cap">caps</GlossaryLink> in bonus formulas — see each product's
              info popover.
            </li>
            <li>
              <strong>Tax refunds are assumed reinvested.</strong> Where contributions are
              tax-deductible, the model estimates the refund at your{' '}
              <GlossaryLink term="marginalRate">marginal rate</GlossaryLink> and feeds it straight
              back into the same products every year (shown as <em>+&hellip; tax reinvest</em> on
              the inputs row). This flatters the headline: it assumes you actually receive that
              refund and reinvest <strong>all</strong> of it rather than spending it, and it ignores
              early-exit clawback of past deductions. If you spend your refund in practice, lower
              the contribution to match.
            </li>
            <li>
              All product pots belong to one plan. They grow at the return you assign per product,
              and at retirement the portfolio is treated as a single pool for sizing the
              <GlossaryLink term="annuity">annuity-style</GlossaryLink> draw, with tax taken product
              by product on each product&apos;s share.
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
              <GlossaryLink term="meansTested">Means-tested</GlossaryLink> or housing-related
              benefits that might support lower-income retirees in practice are <strong>not</strong>{' '}
              modelled.
            </li>
            <li>
              There is no{' '}
              <strong>
                <GlossaryLink term="annuityPurchase">annuity purchase</GlossaryLink>
              </strong>{' '}
              option — only drawing the invested balance over life with fixed return assumptions.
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
    </main>
  )
}
