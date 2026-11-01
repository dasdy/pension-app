import { getCountry } from '../../lib/countries'
import type { ProductDef } from '../../lib/countries/types'
import { deductionPoolUtilization, resolveYearBenefits } from '../../lib/contributionBenefits'
import { fmt } from '../../lib/format'
import { INFO } from '../../lib/info'
import type { AppState } from '../../lib/types'
import { GlossaryHtml } from '../GlossaryHtml'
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
  const { t } = useTranslation(['common', 'inputs'])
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
    const money = (amount: number) => ({ amount: fmt.money(amount, currency) })
    lineParts.push(t('inputs:benefits.youPay', money(benefits.outOfPocketMonthly)))
    if (benefits.stateBonusMonthly > 0) {
      lineParts.push(t('inputs:benefits.state', money(benefits.stateBonusMonthly)))
    }
    if (benefits.employerMatchMonthly > 0) {
      lineParts.push(t('inputs:benefits.employer', money(benefits.employerMatchMonthly)))
    }
    if (benefits.taxRefundMonthly > 0) {
      lineParts.push(t('inputs:benefits.taxReinvest', money(benefits.taxRefundMonthly)))
    }
    lineParts.push(t('inputs:benefits.inPot', money(benefits.totalInPotMonthly)))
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
          <InputRow
            label={t('inputs:benefits.employerMatch')}
            info={<InfoBtn info={INFO.employerMatch} />}
          >
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={em.enabled}
                onChange={(e) => onSetEmployerMatch({ enabled: e.target.checked })}
              />
              <span>{t('inputs:benefits.on')}</span>
            </label>
            <PctInput value01={matchRate} onChange={(v) => onSetEmployerMatch({ matchRate: v })} />
          </InputRow>
        </div>
      )}
      {poolForProduct && productDeductible > 0 && (
        <div className="product-cap-readout">
          <GlossaryHtml
            html={t(
              productRefundShare > 0
                ? 'inputs:benefits.capUsedWithRefundHtml'
                : 'inputs:benefits.capUsedHtml',
              {
                used: fmt.money(productDeductible, currency),
                cap: fmt.money(poolForProduct.annualCap, currency),
                refund: fmt.money(productRefundShare, currency),
                rate: (poolForProduct.marginalRate * 100).toFixed(0),
              },
            )}
          />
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
