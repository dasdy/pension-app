import { getCountry } from '../../../lib/countries'
import { INFO } from '../../../lib/info'
import { useAppStore } from '../../../store/useAppStore'
import { ContributionBenefitsNote } from '../ContributionBenefitsNote'
import { InfoBtn } from '../InfoBtn'
import { InputRow, NumInput, PctInput } from '../NumInput'
import { ProductReturnFields } from '../ProductReturnFields'

export function ContributionsSection() {
  const state = useAppStore()
  const country = getCountry(state.countryId)
  const currency = country.currency

  return (
    <details className="sec" open>
      <summary>
        <span className="sec-title">3. Monthly contributions</span>
        <span className="sec-caret">›</span>
      </summary>
      <div className="sec-body">
        <fieldset>
          <legend className="sr-only">3. Monthly contributions</legend>
          {country.products.map((p) => {
            const prod = state.products[p.key]
            if (!prod) return null
            return (
              <div key={p.key} className="product-row" style={{ ['--accent' as string]: p.accent }}>
                <div className="product-head">
                  <span className="dot" />
                  <span className="pname">{p.name}</span>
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
                  {...(country.contributionBenefits?.employerMatches?.some(
                    (m) => m.productKey === p.key,
                  )
                    ? {
                        onSetEmployerMatch: (patch: { enabled?: boolean; pctOfGross?: number }) => {
                          const cur = state.employerMatches[p.key] ?? {
                            enabled: false,
                            pctOfGross: 0.03,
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
          })}
        </fieldset>
      </div>
    </details>
  )
}
