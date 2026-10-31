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
import { tMsg } from '../../../i18n/msg'

export function ContributionsSection({ layout }: { layout: InputsLayout }) {
  const { t } = useTranslation()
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
          <span className="pname">{tMsg(t, p.nameKey)}</span>
          <InfoBtn info={p.info} />
        </div>
        <div className="product-grid">
          <InputRow label="Monthly">
            <NumInput
              value={prod.monthly}
              onChange={(v) => state.setProduct(p.key, 'monthly', v)}
              step={100}
              min={0}
              suffix={currency.symbol}
            />
          </InputRow>
          <InputRow label="Already invested">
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
            label="Withdraw tax"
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
      title="3. Monthly contributions"
      subtitle="per-product split, return, tax"
      defaultOpen
      spanFull
    >
      <fieldset>
        <legend className="sr-only">3. Monthly contributions</legend>
        {layout === 'grid' ? (
          <div className="inputs-products-grid">{productCards}</div>
        ) : (
          productCards
        )}
      </fieldset>
    </InputSection>
  )
}
