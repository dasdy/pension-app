import type { ProductDef } from '../../lib/countries/types'
import { INFO } from '../../lib/info'
import { effectiveReturnRate, grossReturnRate } from '../../lib/returns'
import type { ProductConfig } from '../../lib/types'
import { InfoBtn } from './InfoBtn'
import { InputRow, PctInput } from './NumInput'

function FeesRow({
  prod,
  onSet,
}: {
  prod: ProductConfig
  onSet: <K extends keyof ProductConfig>(field: K, value: ProductConfig[K]) => void
}) {
  return (
    <InputRow label="Fees (TER)" info={<InfoBtn info={INFO.fees} />}>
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
  prefix,
}: {
  prod: ProductConfig
  p: ProductDef
  inflation: number
  currencySymbol: string
  prefix: string
}) {
  const gross = grossReturnRate(prod, p, inflation)
  const net = effectiveReturnRate(prod, p, inflation)
  const fees = prod.feesAnnual ?? 0
  // For FX-blended rows the gross figure shown is already the blended ₴ return, so we always
  // surface the line — fees are the only thing it expresses for the simple branch.
  if (fees <= 0 && prefix === 'Net of fees') return null
  return (
    <div className="product-effective-return">
      {prefix} in {currencySymbol}: <span className="num">{(net * 100).toFixed(2)}%</span>
      {fees > 0 ? (
        <>
          {' '}
          (<span className="num">{(gross * 100).toFixed(2)}%</span> −{' '}
          <span className="num">{(fees * 100).toFixed(2)}%</span> fees)
        </>
      ) : null}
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
  const supportsFx = p.returnModel === 'fxBlended'
  const fxActive = supportsFx && prod.returnModel === 'fxBlended'
  const fc = p.foreignCurrencyCode ?? 'USD'

  if (!supportsFx) {
    return (
      <>
        <InputRow
          label="Return (nominal)"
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
          prefix="Net of fees"
        />
      </>
    )
  }

  return (
    <>
      <fieldset className="product-return-mode">
        <legend className="sr-only">Return modelling mode</legend>
        <label className="product-return-mode-opt">
          <input
            type="radio"
            name={`return-mode-${p.key}`}
            checked={!fxActive}
            onChange={() => onSet('returnModel', 'simple')}
          />
          <span>Simple return</span>
        </label>
        <label className="product-return-mode-opt">
          <input
            type="radio"
            name={`return-mode-${p.key}`}
            checked={fxActive}
            onChange={() => onSet('returnModel', 'fxBlended')}
          />
          <span>FX-adjusted</span>
        </label>
      </fieldset>
      {fxActive ? (
        <>
          <InputRow
            label={`Return (${fc}, nominal)`}
            info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}
          >
            <PctInput value01={prod.assetReturn} onChange={(v) => onSet('assetReturn', v)} />
          </InputRow>
          <InputRow label="Link FX drift to inflation">
            <input
              type="checkbox"
              checked={prod.fxDriftLinked}
              onChange={(e) => onSet('fxDriftLinked', e.target.checked)}
              aria-label="Use inflation rate as UAH per USD drift"
            />
          </InputRow>
          {!prod.fxDriftLinked && (
            <InputRow label="UAH/USD drift">
              <PctInput value01={prod.fxDrift} onChange={(v) => onSet('fxDrift', v)} />
            </InputRow>
          )}
          <FeesRow prod={prod} onSet={onSet} />
          <EffectiveReturnLine
            prod={prod}
            p={p}
            inflation={inflation}
            currencySymbol={currencySymbol}
            prefix="Effective return"
          />
        </>
      ) : (
        <>
          <InputRow
            label="Return (nominal)"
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
            prefix="Net of fees"
          />
        </>
      )}
    </>
  )
}
