import { getCountry } from '../../../lib/countries'
import { gl } from '../../../lib/glossary'
import { INFO } from '../../../lib/info'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../../store/useAppStore'
import { InfoBtn } from '../InfoBtn'
import { InputSection, type InputsLayout } from '../InputSection'
import { InputRow, NumInput } from '../NumInput'

export function StatePensionSection({ layout }: { layout: InputsLayout }) {
  const state = useAppStore(useShallow((s) => ({ ...selectCountrySlice(s), setField: s.setField })))
  const country = getCountry(state.countryId)
  const currency = country.currency
  const providerHtml = country.statePensionProviderGloss
    ? gl(country.statePensionProviderGloss, country.statePensionProvider)
    : `<strong>${country.statePensionProvider}</strong>`
  const statePensionInfo = {
    title: INFO.statePension.title,
    body: INFO.statePension.body + ` Provider: ${providerHtml}.`,
  }

  return (
    <InputSection
      layout={layout}
      title="4. State pension"
      subtitle={`your expected monthly ${country.statePensionLabel}`}
      defaultOpen={layout === 'grid'}
    >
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
    </InputSection>
  )
}
