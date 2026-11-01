import { getCountry } from '../../../lib/countries'
import { INFO } from '../../../lib/info'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../../store/useAppStore'
import { ContributionBenefitsNote } from '../ContributionBenefitsNote'
import { InfoBtn } from '../InfoBtn'
import { InputSection, type InputsLayout } from '../InputSection'
import { InputRow, NumInput, PctInput } from '../NumInput'
import { ProductReturnFields } from '../ProductReturnFields'
import { useTranslation } from 'react-i18next'
import { productName } from '../../../i18n/countryText'

export function ContributionsSection({ layout }: { layout: InputsLayout }) {
  const { t } = useTranslation(['common', 'inputs'])
  const state = useAppStore(
    useShallow((s) => ({
      ...selectCountrySlice(s),
      setField: s.setField,
      setProduct: s.setProduct,
    })),
  )
  const country = getCountry(state.countryId)
  const currency = country.currency

  const productCards = country.products.map((p) => {
    const prod = state.products[p.key]
    if (!prod) return null
    return (
      <div key={p.key} className="product-row" style={{ ['--accent' as string]: p.accent }}>
        <div className="product-head">
          <span className="dot" />
          <span className="pname">{productName(t, p)}</span>
          <InfoBtn info={p.info} />
        </div>
        <div className="product-grid">
          <InputRow label={t('inputs:contributions.monthly')}>
            <NumInput
              value={prod.monthly}
              onChange={(v) => state.setProduct(p.key, 'monthly', v)}
              step={100}
              min={0}
              suffix={currency.symbol}
            />
          </InputRow>
          <InputRow label={t('inputs:contributions.alreadyInvested')}>
            <NumInput
              value={prod.initialBalance}
              onChange={(v) => state.setProduct(p.key, 'initialBalance', v)}
              step={1000}
              min={0}
              suffix={currency.symbol}
            />
          </InputRow>
          <ProductReturnFields
            p={p}
            prod={prod}
            currencySymbol={currency.symbol}
            inflation={state.inflation}
            onSet={(field, value) => state.setProduct(p.key, field, value)}
          />
          <InputRow
            label={t('inputs:contributions.withdrawTax')}
            info={<InfoBtn info={p.infoWithdrawTax ?? INFO.withdrawTax} />}
          >
            <PctInput
              value01={prod.taxRate}
              onChange={(v) => state.setProduct(p.key, 'taxRate', v)}
            />
          </InputRow>
        </div>
        <ContributionBenefitsNote
          state={state}
          p={p}
          {...(country.contributionBenefits?.employerMatches?.some((m) => m.productKey === p.key)
            ? {
                onSetEmployerMatch: (patch: { enabled?: boolean; matchRate?: number }) => {
                  const cur = state.employerMatches[p.key] ?? {
                    enabled: false,
                    matchRate: 0.03,
                  }
                  state.setField('employerMatches', {
                    ...state.employerMatches,
                    [p.key]: { ...cur, ...patch },
                  })
                },
              }
            : {})}
        />
      </div>
    )
  })

  return (
    <InputSection
      layout={layout}
      title={t('inputs:contributions.title')}
      subtitle={t('inputs:contributions.subtitle')}
      defaultOpen
      spanFull
    >
      <fieldset>
        <legend className="sr-only">{t('inputs:contributions.title')}</legend>
        {layout === 'grid' ? (
          <div className="inputs-products-grid">{productCards}</div>
        ) : (
          productCards
        )}
      </fieldset>
    </InputSection>
  )
}
