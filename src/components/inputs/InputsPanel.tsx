import { calc } from '../../lib/calc'
import { useAppStore } from '../../store/useAppStore'
import { AboutYouSection } from './sections/AboutYouSection'
import { AssumptionsSection } from './sections/AssumptionsSection'
import { ContributionsSection } from './sections/ContributionsSection'
import { InvestmentRateSection } from './sections/InvestmentRateSection'
import { StatePensionSection } from './sections/StatePensionSection'

const INVEST_SLIDER_STEP_PCT = 0.5

export function InputsPanel() {
  const state = useAppStore()
  const net = calc.netSalary(state, state.salary)
  const total = calc.totalMonthlyContrib(state)
  const rate = net > 0 ? total / net : 0
  const investPctRaw = net > 0 ? rate * 100 : 0
  const investPctSlider = Math.min(
    60,
    Math.round(investPctRaw / INVEST_SLIDER_STEP_PCT) * INVEST_SLIDER_STEP_PCT,
  )
  const necessary = Math.max(0, Math.min(state.necessaryExpenses, Math.max(0, net - total)))
  const discretionary = Math.max(0, net - total - necessary)
  const deficit = Math.max(0, state.necessaryExpenses + total - net)
  const maxExp = Math.max(0, net)

  return (
    <form className="inputs-panel" aria-label="Your inputs" onSubmit={(e) => e.preventDefault()}>
      <AboutYouSection />
      <InvestmentRateSection
        net={net}
        total={total}
        rate={rate}
        necessary={necessary}
        discretionary={discretionary}
        deficit={deficit}
        maxExp={maxExp}
        investPctSlider={investPctSlider}
      />
      <ContributionsSection />
      <StatePensionSection />
      <AssumptionsSection />
    </form>
  )
}
