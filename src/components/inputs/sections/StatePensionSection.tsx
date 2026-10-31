import { getCountry } from '../../../lib/countries'
import { glPlaceholder } from '../../../i18n/glossaryHtml'
import { INFO } from '../../../lib/info'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../../store/useAppStore'
import { InfoBtn } from '../InfoBtn'
import { InputSection, type InputsLayout } from '../InputSection'
import { InputRow, NumInput } from '../NumInput'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../../i18n/msg'

export function StatePensionSection({ layout }: { layout: InputsLayout }) {
  const { t } = useTranslation()
  const state = useAppStore(useShallow((s) => ({ ...selectCountrySlice(s), setField: s.setField })))
  const country = getCountry(state.countryId)
  const currency = country.currency
  const provider = tMsg(t, country.statePensionProviderKey)
  const programLabel = tMsg(t, country.statePensionLabelKey)
  const providerHtml = country.statePensionProviderGloss
    ? glPlaceholder(country.statePensionProviderGloss, provider)
    : `<strong>${provider}</strong>`
  const statePensionInfo = { ...INFO.statePension, params: { provider: providerHtml } }

  return (
    <InputSection
      layout={layout}
      title="4. State pension"
      subtitle={`your expected monthly ${programLabel}`}
      defaultOpen={layout === 'grid'}
    >
      <fieldset>
        <legend className="sr-only">4. State pension</legend>
        <InputRow
          label={`Estimated monthly ${programLabel}`}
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
