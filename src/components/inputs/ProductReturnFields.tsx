import { useTranslation } from 'react-i18next'
import type { ProductDef } from '../../lib/countries/types'
import { INFO } from '../../lib/info'
import { effectiveReturnRate, grossReturnRate } from '../../lib/returns'
import { fmt } from '../../lib/format'
import { useCountryLocale } from '../../hooks/useCountryLocale'
import type { ProductConfig } from '../../lib/types'
import { GlossaryHtml } from '../GlossaryHtml'
import { InfoBtn } from './InfoBtn'
import { InputRow, PctInput } from './NumInput'

function FeesRow({
  prod,
  onSet,
}: {
  prod: ProductConfig
  onSet: <K extends keyof ProductConfig>(field: K, value: ProductConfig[K]) => void
}) {
  const { t } = useTranslation(['common', 'inputs'])
  return (
    <InputRow label={t('inputs:returns.fees')} info={<InfoBtn info={INFO.fees} />}>
      <PctInput
        value01={prod.feesAnnual ?? 0}
        onChange={(v) => onSet('feesAnnual', v)}
        step={0.05}
      />
    </InputRow>
  )
}

function EffectiveReturnLine({
  prod,
  p,
  inflation,
  currencySymbol,
  kind,
}: {
  prod: ProductConfig
  p: ProductDef
  inflation: number
  currencySymbol: string
  /** `netOfFees` for simple returns (hidden when fee-free); `effective` for the FX-blended return. */
  kind: 'netOfFees' | 'effective'
}) {
  const { t } = useTranslation(['common', 'inputs'])
  const locale = useCountryLocale()
  const gross = grossReturnRate(prod, p, inflation)
  const net = effectiveReturnRate(prod, p, inflation)
  const fees = prod.feesAnnual ?? 0
  // For FX-blended rows the gross figure shown is already the blended ₴ return, so we always
  // surface the line — fees are the only thing it expresses for the simple branch.
  if (fees <= 0 && kind === 'netOfFees') return null
  const params = {
    symbol: currencySymbol,
    net: fmt.decimal(net * 100, 2, locale),
    gross: fmt.decimal(gross * 100, 2, locale),
    fees: fmt.decimal(fees * 100, 2, locale),
  }
  const html =
    kind === 'netOfFees'
      ? t(
          fees > 0 ? 'inputs:returns.netOfFeesWithFeesHtml' : 'inputs:returns.netOfFeesHtml',
          params,
        )
      : t(
          fees > 0 ? 'inputs:returns.effectiveWithFeesHtml' : 'inputs:returns.effectiveHtml',
          params,
        )
  return (
    <div className="product-effective-return">
      <GlossaryHtml html={html} />
    </div>
  )
}

export function ProductReturnFields({
  p,
  prod,
  currencySymbol,
  inflation,
  onSet,
}: {
  p: ProductDef
  prod: ProductConfig
  currencySymbol: string
  inflation: number
  onSet: <K extends keyof ProductConfig>(field: K, value: ProductConfig[K]) => void
}) {
  const { t } = useTranslation(['common', 'inputs'])
  const supportsFx = p.returnModel === 'fxBlended'
  const fxActive = supportsFx && prod.returnModel === 'fxBlended'
  const fc = p.foreignCurrencyCode ?? 'USD'

  if (!supportsFx) {
    return (
      <>
        <InputRow
          label={t('inputs:returns.nominal')}
          info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}
        >
          <PctInput value01={prod.returnRate} onChange={(v) => onSet('returnRate', v)} />
        </InputRow>
        <FeesRow prod={prod} onSet={onSet} />
        <EffectiveReturnLine
          prod={prod}
          p={p}
          inflation={inflation}
          currencySymbol={currencySymbol}
          kind="netOfFees"
        />
      </>
    )
  }

  return (
    <>
      <fieldset className="product-return-mode">
        <legend className="sr-only">{t('inputs:returns.modeLegend')}</legend>
        <label className="product-return-mode-opt">
          <input
            type="radio"
            name={`return-mode-${p.key}`}
            checked={!fxActive}
            onChange={() => onSet('returnModel', 'simple')}
          />
          <span>{t('inputs:returns.simple')}</span>
        </label>
        <label className="product-return-mode-opt">
          <input
            type="radio"
            name={`return-mode-${p.key}`}
            checked={fxActive}
            onChange={() => onSet('returnModel', 'fxBlended')}
          />
          <span>{t('inputs:returns.fxAdjusted')}</span>
        </label>
      </fieldset>
      {fxActive ? (
        <>
          <InputRow
            label={t('inputs:returns.foreignNominal', { currency: fc })}
            info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}
          >
            <PctInput value01={prod.assetReturn} onChange={(v) => onSet('assetReturn', v)} />
          </InputRow>
          <InputRow label={t('inputs:returns.linkFx')}>
            <input
              type="checkbox"
              checked={prod.fxDriftLinked}
              onChange={(e) => onSet('fxDriftLinked', e.target.checked)}
              aria-label={t('inputs:returns.linkFxAria')}
            />
          </InputRow>
          {!prod.fxDriftLinked && (
            <InputRow label={t('inputs:returns.fxDrift')}>
              {/* Negative drift = the hryvnia strengthens. */}
              <PctInput value01={prod.fxDrift} onChange={(v) => onSet('fxDrift', v)} min={-30} />
            </InputRow>
          )}
          <FeesRow prod={prod} onSet={onSet} />
          <EffectiveReturnLine
            prod={prod}
            p={p}
            inflation={inflation}
            currencySymbol={currencySymbol}
            kind="effective"
          />
        </>
      ) : (
        <>
          <InputRow
            label={t('inputs:returns.nominal')}
            info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}
          >
            <PctInput value01={prod.returnRate} onChange={(v) => onSet('returnRate', v)} />
          </InputRow>
          <FeesRow prod={prod} onSet={onSet} />
          <EffectiveReturnLine
            prod={prod}
            p={p}
            inflation={inflation}
            currencySymbol={currencySymbol}
            kind="netOfFees"
          />
        </>
      )}
    </>
  )
}
