import { useTranslation } from 'react-i18next'
import { useShallow } from 'zustand/react/shallow'
import { calc } from '../../lib/calc'
import { selectCountrySlice, useAppStore } from '../../store/useAppStore'
import type { InputsLayout } from './InputSection'
import { AboutYouSection } from './sections/AboutYouSection'
import { AssumptionsSection } from './sections/AssumptionsSection'
import { ContributionsSection } from './sections/ContributionsSection'
import { InvestmentRateSection } from './sections/InvestmentRateSection'
import { StatePensionSection } from './sections/StatePensionSection'

const INVEST_SLIDER_STEP_PCT = 0.5

export function InputsPanel({ layout = 'sidebar' }: { layout?: InputsLayout }) {
  const { t } = useTranslation(['common', 'inputs'])
  const state = useAppStore(useShallow(selectCountrySlice))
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

  const formClass = layout === 'grid' ? 'inputs-grid' : 'inputs-panel'

  return (
    <form
      className={formClass}
      aria-label={t('inputs:panel.title')}
      onSubmit={(e) => e.preventDefault()}
    >
      <AboutYouSection layout={layout} />
      <InvestmentRateSection
        layout={layout}
        net={net}
        total={total}
        rate={rate}
        necessary={necessary}
        discretionary={discretionary}
        deficit={deficit}
        maxExp={maxExp}
        investPctSlider={investPctSlider}
      />
      <ContributionsSection layout={layout} />
      <StatePensionSection layout={layout} />
      <AssumptionsSection layout={layout} />
    </form>
  )
}
