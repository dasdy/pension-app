import { getCountry } from '../../../lib/countries'
import { glPlaceholder } from '../../../i18n/glossaryHtml'
import { INFO } from '../../../lib/info'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../../store/useAppStore'
import { InfoBtn } from '../InfoBtn'
import { InputSection, type InputsLayout } from '../InputSection'
import { InputRow, NumInput } from '../NumInput'
import { useTranslation } from 'react-i18next'
import { statePensionText } from '../../../i18n/countryText'

export function StatePensionSection({ layout }: { layout: InputsLayout }) {
  const { t } = useTranslation(['common', 'inputs'])
  const state = useAppStore(useShallow((s) => ({ ...selectCountrySlice(s), setField: s.setField })))
  const country = getCountry(state.countryId)
  const currency = country.currency
  const { provider, programLabel } = statePensionText(t, country)
  const providerHtml = country.statePensionProviderGloss
    ? glPlaceholder(country.statePensionProviderGloss, provider)
    : `<strong>${provider}</strong>`
  const statePensionInfo = { ...INFO.statePension, params: { provider: providerHtml } }

  return (
    <InputSection
      layout={layout}
      title={t('inputs:statePension.title')}
      subtitle={t('inputs:statePension.subtitle', { program: programLabel })}
      defaultOpen={layout === 'grid'}
    >
      <fieldset>
        <legend className="sr-only">{t('inputs:statePension.title')}</legend>
        <InputRow
          label={t('inputs:statePension.estimated', { program: programLabel })}
          hint={t('inputs:statePension.hint')}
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
