# Pension projection

The vocabulary of a household's retirement plan: income, saving through tax-treated Products, and the projected draw in retirement. (Not to be confused with the in-app jargon explainer that end users see. That one is written for them, and this one is for the people building the model.)

## Language

### Income

**Gross income**:
Monthly earnings before payroll taxes and social contributions. For an employee this is the salary. For an individual contractor it is the revenue.
_Avoid_: Salary (as the umbrella term), wage, pay

**Net income**:
Gross income minus the payroll taxes and contributions of the country's employee or contractor regime: the money that actually arrives each month.
_Avoid_: Net salary, take-home (in model discussions)

**Contractor regime**:
A country-specific self-employment tax regime (e.g. ФОП, OSVČ) under which Gross income is the revenue and Net income follows that regime's own rules instead of employee payroll.
_Avoid_: IC mode, freelancer mode

### Saving

**Product**:
A tax-treated savings wrapper (e.g. DPS, ISA, SIPP, stavební spoření). It sets tax treatment, state incentives and withdrawal order, whatever is held inside it. The same fund held in an ISA and in a SIPP counts as two Products.
_Avoid_: Account, fund, scheme, plan

**Contribution**:
The monthly amount the household pays into one Product, before any employer match or state subsidy.
_Avoid_: Deposit, payment, investment

**Investment rate**:
The total of all Contributions as a share of Net income. It is a summary of the Contributions, not a separate input: changing it scales every Product's Contribution up or down in proportion.
_Avoid_: Savings rate, contribution rate (and don't fold the Employer match into it)

**Contribution benefit**:
Money added to a Product on top of a Contribution because that Contribution was made: an Employer match, a State subsidy or a Tax refund.
_Avoid_: Bonus, incentive, perk

**Employer match**:
An employer's payment into a Product, sized as a share of Gross income or of the Contribution.
_Avoid_: Employer contribution

**State subsidy**:
A government payment into a Product, tied to the Contribution (e.g. the DPS state contribution, UK relief at source).
_Avoid_: State bonus, tax relief, state contribution

**Tax refund**:
Income tax saved because a Contribution is deductible from the tax base, valued at the marginal rate. The model assumes it is reinvested into the same Product every year.
_Avoid_: Tax relief, tax deduction (for the money), tax reinvest

**Inflow**:
Everything that enters a Product in a month: the Contribution plus its Contribution benefits.
_Avoid_: Effective contribution, total in pot

**Pot**:
The combined balance of all the household's Products at a point in time.
_Avoid_: Portfolio, savings, wealth, nest egg

### Returns

**Return**:
The expected long-run annual growth of a Product while saving: nominal, in local currency, before fees. Any other return figure is named with a qualifier.
_Avoid_: Yield, performance, gross return (as a separate term)

**Asset return**:
What the underlying holding earns in its own (foreign) currency, before conversion to local currency. Combined with currency drift, it produces the Return.
_Avoid_: USD return, fund return

**Return after fees**:
Return minus the Product's annual fees.
_Avoid_: Net return, effective return

**Compounded return**:
Return after fees, reduced for volatility drag: the rate at which a balance actually grows over the long run.
_Avoid_: Geometric return, realised return

**Retirement return**:
The expected annual growth of the Pot from retirement age onward. It is a single rate that replaces each Product's own Return.
_Avoid_: Drawdown return, post-retirement return

### Retirement

**Draw**:
The monthly amount taken out of the Pot in retirement, before Withdrawal tax. It is set in today's money and stays level in real terms.
_Avoid_: Withdrawal (for the amount), payout, gross draw (as a separate term)

**Withdrawal tax**:
Tax charged on a Draw, under each Product's tax treatment.
_Avoid_: Draw tax, pension tax

**Net draw**:
Draw minus Withdrawal tax: the private part of Retirement income.
_Avoid_: Private income, after-tax income, after-tax draw

**State pension**:
The public pension the household receives from retirement age, entered as a monthly amount in today's money.
_Avoid_: Public pension, social pension

**Retirement income**:
Net draw plus State pension: what the household lives on each month in retirement.
_Avoid_: Monthly income, total income, pension

**Withdrawal strategy**:
How the Draw is set and where it comes from, made of Withdrawal sizing and Withdrawal sequencing.
_Avoid_: Drawdown plan, decumulation strategy

**Withdrawal sizing**:
The rule that sets how big the Draw is: either amortising the Pot to life expectancy, or a fixed rate of the Pot at retirement.
_Avoid_: Draw sizing, withdrawal mode

**Withdrawal sequencing**:
The rule that sets which Products fund each Draw.
_Avoid_: Draw order, withdrawal priority

### Money

**Nominal**:
An amount in the money of the year it occurs, with inflation included.
_Avoid_: Future money, actual money

**Real**:
An amount with inflation removed, expressed in today's purchasing power. "In today's money" is an accepted phrase for it.
_Avoid_: Inflation-adjusted, constant money, deflated

### Financial independence

**Spending target**:
The monthly Real spending the household wants to sustain. It is either Lifestyle spending or Lean spending, and it is the target for both the FI target and the goal-seek.
_Avoid_: FI baseline, current spending, expenses (used alone)

**Lifestyle spending**:
Net income minus Contributions: what the household spends today.
_Avoid_: Take-home spending, current spending

**Lean spending**:
The household's necessary expenses only.
_Avoid_: Necessary spending, minimum spending, survival budget

**FI target**:
The Pot that sustains the Spending target on its own under the 4% rule: 25 × the annual Spending target, in Real terms. It ignores the State pension on purpose: financial independence means not depending on state income.
_Avoid_: FI number, freedom number, target pot

**Years until FI**:
The number of years from today until the Pot (in Real terms) first reaches the FI target, counted only up to retirement age.
_Avoid_: FI date, time to FI

**Coast FI**:
The state where the Pot already held would grow to the FI target by retirement age with no further Contributions.
_Avoid_: Coasting, Barista FI (a different concept)

**Replacement rate**:
Retirement income as a share of Net income: a net-to-net ratio, unlike the gross-based rates many official sources quote.
_Avoid_: Replacement ratio, income ratio
