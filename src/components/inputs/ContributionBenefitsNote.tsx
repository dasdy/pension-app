import { getCountry } from '../../lib/countries'
import type { ProductDef } from '../../lib/countries/types'
import { deductionPoolUtilization, resolveYearBenefits } from '../../lib/contributionBenefits'
import { fmt } from '../../lib/format'
import { INFO } from '../../lib/info'
import type { AppState } from '../../lib/types'
import { GlossaryHtml } from '../GlossaryHtml'
import { GlossaryLink } from '../GlossaryLink'
import { InfoBtn } from './InfoBtn'
import { InputRow, PctInput } from './NumInput'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'

export function ContributionBenefitsNote({
  state,
  p,
  onSetEmployerMatch,
}: {
  state: AppState
  p: ProductDef
  onSetEmployerMatch?: (patch: { enabled?: boolean; matchRate?: number }) => void
}) {
  const { t } = useTranslation()
  const country = getCountry(state.countryId)
  const currency = country.currency
  const note = tMsg(t, p.noteKey)
  if (!country.contributionBenefits) {
    return (
      <div className="product-note">
        <GlossaryHtml html={note} />
      </div>
    )
  }

  const benefits = resolveYearBenefits(state, 0)?.byProduct[p.key]
  const pools = deductionPoolUtilization(state, 0)
  const poolForProduct = pools.find((pool) => pool.byProduct[p.key] != null)
  const matchDef = country.contributionBenefits.employerMatches?.find((m) => m.productKey === p.key)
  const em = state.employerMatches[p.key]
  const matchRate =
    em?.matchRate ??
    (em as { pctOfGross?: number } | undefined)?.pctOfGross ??
    matchDef?.defaultMatchRate ??
    0

  const lineParts: string[] = []
  if (benefits) {
    lineParts.push(`You pay ${fmt.money(benefits.outOfPocketMonthly, currency)}/mo`)
    if (benefits.stateBonusMonthly > 0) {
      lineParts.push(`+${fmt.money(benefits.stateBonusMonthly, currency)} state`)
    }
    if (benefits.employerMatchMonthly > 0) {
      lineParts.push(`+${fmt.money(benefits.employerMatchMonthly, currency)} employer`)
    }
    if (benefits.taxRefundMonthly > 0) {
      lineParts.push(`+${fmt.money(benefits.taxRefundMonthly, currency)} tax reinvest`)
    }
    lineParts.push(`→ ${fmt.money(benefits.totalInPotMonthly, currency)} in pot`)
  } else {
    lineParts.push(note)
  }

  const productDeductible = poolForProduct?.byProduct[p.key]?.deductibleAnnual ?? 0
  const productRefundShare =
    poolForProduct && poolForProduct.used > 0
      ? (poolForProduct.estimatedRefundAnnual * productDeductible) / poolForProduct.used
      : 0

  return (
    <>
      {matchDef && onSetEmployerMatch && em && (
        <div className="product-benefits-extra">
          <InputRow label="Employer match" info={<InfoBtn info={INFO.employerMatch} />}>
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={em.enabled}
                onChange={(e) => onSetEmployerMatch({ enabled: e.target.checked })}
              />
              <span>On</span>
            </label>
            <PctInput value01={matchRate} onChange={(v) => onSetEmployerMatch({ matchRate: v })} />
          </InputRow>
        </div>
      )}
      {poolForProduct && productDeductible > 0 && (
        <div className="product-cap-readout">
          <GlossaryLink term="taxDeduction" /> used: {fmt.money(productDeductible, currency)}/yr of{' '}
          {fmt.money(poolForProduct.annualCap, currency)} cap
          {productRefundShare > 0 && (
            <>
              {' '}
              · est. refund {fmt.money(productRefundShare, currency)}/yr at{' '}
              {(poolForProduct.marginalRate * 100).toFixed(0)}%
            </>
          )}
          <InfoBtn info={INFO.taxDeductionRefund} />
        </div>
      )}
      <div className="product-note">
        {benefits ? lineParts.join(' · ') : <GlossaryHtml html={note} />}
      </div>
      {p.infoContributionBenefits && (
        <div className="product-note-sub">
          <InfoBtn info={p.infoContributionBenefits} />
        </div>
      )}
    </>
  )
}
