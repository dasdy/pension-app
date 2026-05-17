import type { ProductDef } from '../../lib/countries/types'
import { INFO } from '../../lib/info'
import { effectiveReturnRate } from '../../lib/returns'
import type { ProductConfig } from '../../lib/types'
import { InfoBtn } from './InfoBtn'
import { InputRow, PctInput } from './NumInput'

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
      <InputRow label="Return" info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}>
        <PctInput value01={prod.returnRate} onChange={(v) => onSet('returnRate', v)} />
      </InputRow>
    )
  }

  const effectivePct = (effectiveReturnRate(prod, p, inflation) * 100).toFixed(1)

  return (
    <>
      <div className="product-return-mode" role="group" aria-label="Return modelling mode">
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
      </div>
      {fxActive ? (
        <>
          <InputRow
            label={`Return (${fc})`}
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
          <div className="product-effective-return num">
            Effective return in {currencySymbol}: {effectivePct}%
          </div>
        </>
      ) : (
        <InputRow label="Return" info={<InfoBtn info={p.infoReturnRate ?? INFO.returnRate} />}>
          <PctInput value01={prod.returnRate} onChange={(v) => onSet('returnRate', v)} />
        </InputRow>
      )}
    </>
  )
}
