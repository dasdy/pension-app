import type { ProductDef } from './countries/types'
import type { ProductConfig } from './types'

export type ReturnModel = 'simple' | 'fxBlended'

/** Nominal local-currency return from foreign asset return and UAH/USD drift. */
export function blendNominalReturn(assetReturn: number, fxDrift: number): number {
  return (1 + assetReturn) * (1 + fxDrift) - 1
}

export function isFxBlended(row: ProductConfig, def: ProductDef): boolean {
  return row.returnModel === 'fxBlended' && def.returnModel === 'fxBlended'
}

export function fxDriftForRow(row: ProductConfig, inflation: number): number {
  return row.fxDriftLinked ? inflation : row.fxDrift
}

/** Annual return used in projections for this product row. */
export function effectiveReturnRate(
  row: ProductConfig,
  def: ProductDef,
  inflation: number,
): number {
  if (!isFxBlended(row, def)) return row.returnRate
  const asset = row.assetReturn ?? def.defaultAssetReturn ?? row.returnRate
  const fx = fxDriftForRow(row, inflation)
  return blendNominalReturn(asset, fx)
}
