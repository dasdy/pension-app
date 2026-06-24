import { useId } from 'react'
import type { CurrencyDef } from '../../lib/countries/types'
import { fmt } from '../../lib/format'
import { INFO } from '../../lib/info'
import { InfoBtn } from './InfoBtn'
import { NumInput } from './NumInput'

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
  const salaryInputId = useId()
  const isYearly = salaryMode === 'yearly'
  const displayValue = isYearly ? Math.round(salary * 12) : salary
  const step = isYearly ? 12000 : 1000
  const altLabel = isYearly ? 'monthly' : 'yearly'
  const altAmount = isYearly ? salary : Math.round(salary * 12)

  return (
    <div className="in-row salary-row">
      <div className="salary-row-left">
        <label htmlFor={salaryInputId}>
          Gross salary
          <InfoBtn info={INFO.salary} />
        </label>
        <fieldset className="real-toggle salary-period-toggle">
          <legend className="sr-only">Salary period</legend>
          <button
            type="button"
            className={`rt-btn ${!isYearly ? 'on' : ''}`}
            aria-pressed={!isYearly}
            onClick={() => onModeChange('monthly')}
          >
            /mo
          </button>
          <button
            type="button"
            className={`rt-btn ${isYearly ? 'on' : ''}`}
            aria-pressed={isYearly}
            onClick={() => onModeChange('yearly')}
          >
            /yr
          </button>
        </fieldset>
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
        gross <span className="num">{fmt.money(altAmount, currency)}</span> {altLabel}
      </div>
    </div>
  )
}
