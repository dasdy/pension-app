import { calc } from '../../../lib/calc'
import { getCountry } from '../../../lib/countries'
import { fmt } from '../../../lib/format'
import { INFO } from '../../../lib/info'
import { useAppStore } from '../../../store/useAppStore'
import { InfoBtn } from '../InfoBtn'
import { InputRow, NumInput } from '../NumInput'
import { SalaryRow } from '../SalaryRow'

export function AboutYouSection() {
  const state = useAppStore()
  const country = getCountry(state.countryId)
  const currency = country.currency
  const net = calc.netSalary(state, state.salary)
  const contractor = country.contractor
  const activeContractorMode =
    contractor && state.contractorMode
      ? (contractor.modes.find((m) => m.key === state.contractorMode) ?? null)
      : null
  const isContractor = activeContractorMode !== null
  const rawNote = activeContractorMode?.breakdownNote ?? country.payrollBreakdownNote
  const payrollNote = typeof rawNote === 'function' ? rawNote(state.salary) : rawNote

  return (
    <details className="sec" open>
      <summary>
        <span className="sec-title">1. About you</span>
        <span className="sec-caret">›</span>
      </summary>
        <div className="sec-body">
          <fieldset>
            <legend className="sr-only">1. About you</legend>
          <InputRow label="Current age" info={<InfoBtn info={INFO.lifeExp} />}>
            <NumInput
              value={state.currentAge}
              onChange={(v) => state.setField('currentAge', v)}
              step={1}
              min={18}
              max={80}
              suffix="yrs"
            />
          </InputRow>
          <InputRow label="Retirement age">
            <NumInput
              value={state.retireAge}
              onChange={(v) => state.setField('retireAge', v)}
              step={1}
              min={50}
              max={75}
              suffix="yrs"
            />
          </InputRow>
          <InputRow label="Life expectancy" info={<InfoBtn info={INFO.lifeExp} />}>
            <NumInput
              value={state.lifeExp}
              onChange={(v) => state.setField('lifeExp', v)}
              step={1}
              min={60}
              max={110}
              suffix="yrs"
            />
          </InputRow>
          <SalaryRow
            salary={state.salary}
            salaryMode={state.salaryMode}
            currencySymbol={currency.symbol}
            currency={currency}
            onSalaryChange={(v) => state.setField('salary', v)}
            onModeChange={(m) => state.setField('salaryMode', m)}
          />
          <div className="derived-net">
            <div className="derived-arrow-row">
              <span className="derived-arrow">↓</span>
              <span className="derived-arrow-label">after tax & insurance</span>
            </div>
            <div className="derived-main">
              <div>
                <div className="derived-title">Net salary</div>
                <div className="derived-sub">your take-home</div>
              </div>
              <div className="num derived-value">
                {fmt.money(net, currency)}
                <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 400 }}>/mo</span>
              </div>
            </div>
            <div
              className="derived-breakdown"
              dangerouslySetInnerHTML={{ __html: payrollNote }}
            />
            {contractor && (
              <div className="derived-contractor">
                <label className="derived-contractor-toggle">
                  <input
                    type="checkbox"
                    checked={isContractor}
                    onChange={(e) =>
                      state.setField(
                        'contractorMode',
                        e.target.checked ? contractor.modes[0]!.key : null,
                      )
                    }
                    aria-label={contractor.checkboxLabel}
                  />
                  <span>{contractor.checkboxLabel}</span>
                </label>
                {isContractor && contractor.modes.length > 1 && (
                  <select
                    className="derived-contractor-select"
                    value={activeContractorMode!.key}
                    onChange={(e) => state.setField('contractorMode', e.target.value)}
                    aria-label="Individual contractor tax regime"
                  >
                    {contractor.modes.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>
          <InputRow label="Grow contributions with inflation" info={<InfoBtn info={INFO.scaleContributions} />}>
            <input
              type="checkbox"
              checked={state.scaleContributionsWithInflation}
              onChange={(e) => state.setField('scaleContributionsWithInflation', e.target.checked)}
            />
          </InputRow>
          <InputRow
            label="Show salary rising with inflation (nominal benchmarks)"
            info={<InfoBtn info={INFO.scaleSalary} />}
          >
            <input
              type="checkbox"
              checked={state.scaleSalaryWithInflation}
              onChange={(e) => state.setField('scaleSalaryWithInflation', e.target.checked)}
            />
          </InputRow>
          </fieldset>
        </div>
    </details>
  )
}
