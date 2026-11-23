import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../../lib/countries/types'
import { fmt } from '../../lib/format'
import { GlossaryHtml } from '../GlossaryHtml'
import { INFO } from '../../lib/info'
import { InfoBtn } from './InfoBtn'
import { NumInput } from './NumInput'
import { SegmentedToggle } from './SegmentedToggle'

export function SalaryRow({
  salary,
  salaryMode,
  currencySymbol,
  currency,
  onSalaryChange,
  onModeChange,
}: {
  salary: number
  salaryMode: 'monthly' | 'yearly'
  currencySymbol: string
  currency: CurrencyDef
  onSalaryChange: (v: number) => void
  onModeChange: (m: 'monthly' | 'yearly') => void
}) {
  const { t } = useTranslation(['common', 'inputs'])
  const salaryInputId = useId()
  const isYearly = salaryMode === 'yearly'
  const displayValue = isYearly ? Math.round(salary * 12) : salary
  const step = isYearly ? 12000 : 1000
  const altAmount = isYearly ? salary : Math.round(salary * 12)

  return (
    <div className="in-row salary-row">
      <div className="salary-row-left">
        <label htmlFor={salaryInputId}>
          {t('inputs:salary.label')}
          <InfoBtn info={INFO.salary} />
        </label>
        <SegmentedToggle
          className="salary-period-toggle"
          legend={t('inputs:salary.period')}
          value={isYearly ? 'yearly' : 'monthly'}
          onChange={onModeChange}
          options={[
            { value: 'monthly', label: t('units.perMonth') },
            { value: 'yearly', label: t('units.perYear') },
          ]}
        />
      </div>
      <div className={isYearly ? 'salary-num-wide' : undefined}>
        <NumInput
          id={salaryInputId}
          value={displayValue}
          onChange={(v) => onSalaryChange(isYearly ? Math.round(v / 12) : v)}
          step={step}
          min={0}
          suffix={currencySymbol}
        />
      </div>
      <div className="in-hint">
        <GlossaryHtml
          html={t(isYearly ? 'inputs:salary.altMonthlyHtml' : 'inputs:salary.altYearlyHtml', {
            amount: fmt.money(altAmount, currency),
          })}
        />
      </div>
    </div>
  )
}
