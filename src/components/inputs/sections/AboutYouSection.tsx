import { GlossaryHtml } from '../../GlossaryHtml'
import { calc } from '../../../lib/calc'
import { getCountry } from '../../../lib/countries'
import { fmt } from '../../../lib/format'
import { INFO } from '../../../lib/info'
import { LONGEVITY_MODE_LABELS, survivalFractionAtAge } from '../../../lib/longevity'
import { AGE_BOUNDS, ageRange, type AgeKey } from '../../../lib/ageBounds'
import { useTransientNotice } from '../../../hooks/useTransientNotice'
import type { LongevityMode } from '../../../lib/types'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../../store/useAppStore'
import { InfoBtn } from '../InfoBtn'
import { InputSection, type InputsLayout } from '../InputSection'
import { InputRow, NumInput } from '../NumInput'
import { SalaryRow } from '../SalaryRow'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../../i18n/msg'
import { msg } from '../../../lib/msg'

export function AboutYouSection({ layout }: { layout: InputsLayout }) {
  const { t } = useTranslation(['common', 'inputs'])
  const state = useAppStore(
    useShallow((s) => ({
      ...selectCountrySlice(s),
      setField: s.setField,
      setLongevityMode: s.setLongevityMode,
    })),
  )
  const country = getCountry(state.countryId)
  const currency = country.currency
  const net = calc.netSalary(state, state.salary)
  const contractor = country.contractor
  const activeContractorMode =
    contractor && state.contractorMode
      ? (contractor.modes.find((m) => m.key === state.contractorMode) ?? null)
      : null
  const isContractor = activeContractorMode !== null
  const rawNote = activeContractorMode?.breakdownNote ?? msg(country.payrollBreakdownNoteKey)
  const payrollNote = tMsg(t, typeof rawNote === 'function' ? rawNote(state.salary) : rawNote)

  // Longevity-percentile planning: anchor the Gompertz median on the country's
  // default life-expectancy (stable per country) so the chips don't move as the
  // user changes the horizon. The readout frames whatever age is currently set.
  const longevityMedian = country.demographics.lifeExpectancy
  const liveLongerPct = Math.round(
    survivalFractionAtAge(state.currentAge, longevityMedian, state.lifeExp) * 100,
  )
  const longevityModes: LongevityMode[] = ['custom', 'median', 'p75', 'p90', 'p95']

  // Cross-field age bounds: retirement can't precede the current age, and the plan must run
  // a year past retirement. The store enforces the same rules (`constrainAges`).
  const ages = { currentAge: state.currentAge, retireAge: state.retireAge, lifeExp: state.lifeExp }
  const currentRange = ageRange('currentAge', ages)
  const retireRange = ageRange('retireAge', ages)
  const lifeRange = ageRange('lifeExp', ages)

  // An edit can move a later age to keep the order. Say so, since it changes another field.
  const [moved, setMoved] = useTransientNotice<string[]>()
  const setAge = (key: AgeKey, v: number) => {
    const before = useAppStore.getState()
    state.setField(key, v)
    const after = useAppStore.getState()
    const notes: string[] = []
    if (key === 'currentAge' && after.retireAge !== before.retireAge) {
      notes.push(t('inputs:aboutYou.adjustedRetire', { age: fmt.age(after.retireAge) }))
    }
    // In custom mode only the age rules move lifeExp; a percentile mode that had to move
    // flips to custom too. A percentile re-derivation (mode unchanged) is not a correction.
    if (key !== 'lifeExp' && after.lifeExp !== before.lifeExp && after.longevityMode === 'custom') {
      notes.push(t('inputs:aboutYou.adjustedLife', { age: fmt.age(after.lifeExp) }))
    }
    setMoved(notes.length > 0 ? notes : null)
  }

  return (
    <InputSection
      layout={layout}
      title={t('inputs:aboutYou.title')}
      subtitle={t('inputs:aboutYou.subtitle')}
      defaultOpen
    >
      <fieldset>
        <legend className="sr-only">{t('inputs:aboutYou.title')}</legend>
        <InputRow label={t('inputs:aboutYou.currentAge')} info={<InfoBtn info={INFO.currentAge} />}>
          <NumInput
            value={state.currentAge}
            onChange={(v) => setAge('currentAge', v)}
            step={1}
            min={currentRange.min}
            max={currentRange.max}
            suffix={t('units.years')}
          />
        </InputRow>
        <InputRow label={t('inputs:aboutYou.retireAge')}>
          <NumInput
            value={state.retireAge}
            onChange={(v) => setAge('retireAge', v)}
            step={1}
            min={retireRange.min}
            max={retireRange.max}
            suffix={t('units.years')}
            {...(retireRange.min > AGE_BOUNDS.retireAge.min
              ? { minReason: t('inputs:aboutYou.retireMinReason') }
              : {})}
          />
        </InputRow>
        <InputRow label={t('inputs:aboutYou.lifeExp')} info={<InfoBtn info={INFO.lifeExp} />}>
          <NumInput
            value={state.lifeExp}
            onChange={(v) => setAge('lifeExp', v)}
            step={1}
            min={lifeRange.min}
            max={lifeRange.max}
            suffix={t('units.years')}
            {...(lifeRange.min > AGE_BOUNDS.lifeExp.min
              ? { minReason: t('inputs:aboutYou.lifeMinReason') }
              : {})}
          />
        </InputRow>
        {moved && (
          <output className="num-msg">
            {moved.map((note) => (
              <span key={note} style={{ display: 'block' }}>
                {note}
              </span>
            ))}
          </output>
        )}
        <div className="longevity-plan">
          <div
            className="longevity-modes"
            role="radiogroup"
            aria-label={t('inputs:aboutYou.longevityGroup')}
          >
            {longevityModes.map((mode) => {
              const active = state.longevityMode === mode
              return (
                <label
                  key={mode}
                  className={`longevity-modes-opt${active ? ' is-active' : ''}`}
                  title={
                    mode === 'custom'
                      ? t('inputs:aboutYou.longevityCustomTitle')
                      : t('inputs:aboutYou.longevityPercentileTitle', {
                          percentile: tMsg(t, LONGEVITY_MODE_LABELS[mode]),
                        })
                  }
                >
                  <input
                    type="radio"
                    name="longevity-mode"
                    checked={active}
                    onChange={() => state.setLongevityMode(mode)}
                  />
                  <span>{tMsg(t, LONGEVITY_MODE_LABELS[mode])}</span>
                </label>
              )
            })}
          </div>
          <p className="longevity-readout">
            {t('inputs:aboutYou.longevityReadout', {
              age: state.lifeExp,
              pct: liveLongerPct,
              currentAge: state.currentAge,
            })}
          </p>
        </div>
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
            <span className="derived-arrow-label">{t('inputs:aboutYou.afterTax')}</span>
          </div>
          <div className="derived-main">
            <div>
              <div className="derived-title">{t('inputs:aboutYou.netSalary')}</div>
              <div className="derived-sub">{t('inputs:aboutYou.takeHome')}</div>
            </div>
            <div className="num derived-value">
              {fmt.money(net, currency)}
              <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 400 }}>
                {t('units.perMonth')}
              </span>
            </div>
          </div>
          <div className="derived-breakdown">
            <GlossaryHtml html={payrollNote} />
          </div>
          {contractor && (
            <div className="derived-contractor">
              <label className="derived-contractor-toggle">
                <input
                  type="checkbox"
                  checked={isContractor}
                  onChange={(e) =>
                    state.setField(
                      'contractorMode',
                      e.target.checked ? contractor.modes[0].key : null,
                    )
                  }
                />
                <GlossaryHtml html={tMsg(t, contractor.checkboxLabelKey)} />
              </label>
              {isContractor && contractor.modes.length > 1 && (
                <select
                  className="derived-contractor-select"
                  value={activeContractorMode.key}
                  onChange={(e) => state.setField('contractorMode', e.target.value)}
                  aria-label={t('inputs:aboutYou.contractorRegime')}
                >
                  {contractor.modes.map((m) => (
                    <option key={m.key} value={m.key}>
                      {tMsg(t, m.labelKey)}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>
        <InputRow
          label={t('inputs:aboutYou.growContributions')}
          info={<InfoBtn info={INFO.scaleContributions} />}
        >
          <input
            type="checkbox"
            checked={state.scaleContributionsWithInflation}
            onChange={(e) => state.setField('scaleContributionsWithInflation', e.target.checked)}
          />
        </InputRow>
        <InputRow
          label={t('inputs:aboutYou.scaleSalary')}
          info={<InfoBtn info={INFO.scaleSalary} />}
        >
          <input
            type="checkbox"
            checked={state.scaleSalaryWithInflation}
            onChange={(e) => state.setField('scaleSalaryWithInflation', e.target.checked)}
          />
        </InputRow>
      </fieldset>
    </InputSection>
  )
}
