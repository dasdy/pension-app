import { getCountry } from '../../../lib/countries'
import { INFO } from '../../../lib/info'
import { useAppStore } from '../../../store/useAppStore'
import { InfoBtn } from '../InfoBtn'
import { InputRow, NumInput } from '../NumInput'

export function StatePensionSection() {
  const state = useAppStore()
  const country = getCountry(state.countryId)
  const currency = country.currency
  const statePensionInfo = {
    title: INFO.statePension.title,
    body: INFO.statePension.body + ` Provider: <strong>${country.statePensionProvider}</strong>.`,
  }

  return (
    <details className="sec">
      <summary>
        <span className="sec-title">4. State pension</span>
        <span className="sec-caret">›</span>
      </summary>
        <div className="sec-body">
          <fieldset>
            <legend className="sr-only">4. State pension</legend>
          <InputRow
            label={`Estimated monthly ${country.statePensionLabel}`}
            hint="in today's money"
            info={<InfoBtn info={statePensionInfo} />}
          >
            <NumInput
              value={state.statePension}
              onChange={(v) => state.setField('statePension', v)}
              step={500}
              min={0}
              suffix={currency.symbol}
            />
          </InputRow>
          </fieldset>
        </div>
    </details>
  )
}
