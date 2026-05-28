import { getCountry } from './countries'
import type { TaxCategory } from './countries/types'
import type { AppState, ProductKey } from './types'

/**
 * Order in which product balances are drained under the state's withdrawal
 * strategy. Returns an ordered array of groups; products inside a group are
 * drained pro-rata together, and the next group only starts to drain once
 * the prior group is empty.
 */
export function withdrawalGroups(state: AppState): ProductKey[][] {
  const country = getCountry(state.countryId)
  const strategy = state.withdrawalStrategy
  if (strategy === 'proRata') return [country.products.map((p) => p.key)]
  if (strategy === 'taxableFirst') {
    const buckets: Record<TaxCategory, ProductKey[]> = {
      taxable: [],
      taxDeferred: [],
      taxFree: [],
    }
    for (const p of country.products) buckets[p.taxCategory].push(p.key)
    return [buckets.taxable, buckets.taxDeferred, buckets.taxFree].filter((g) => g.length > 0)
  }
  // taxEfficient: explicit `withdrawalPriority` always sorts before any tax-rate-derived
  // value (offset into a separate negative range), so a country setting
  // `withdrawalPriority: 0` reliably puts that product ahead of all 0%-tax products that
  // are implicitly assigned priority 0 via their `taxRate`. Products at the same final
  // priority are pooled into a single group (drained pro-rata among themselves).
  const EXPLICIT_OFFSET = -1_000_000
  const rows = country.products.map((p) => {
    const taxRate = state.products[p.key]?.taxRate ?? p.defaultTaxRate
    const priority =
      p.withdrawalPriority !== undefined
        ? EXPLICIT_OFFSET + p.withdrawalPriority
        : Math.round(taxRate * 10000)
    return { key: p.key, priority }
  })
  rows.sort((a, b) => a.priority - b.priority)
  const groups: ProductKey[][] = []
  let lastPriority: number | null = null
  for (const r of rows) {
    if (lastPriority === null || r.priority !== lastPriority) {
      groups.push([r.key])
      lastPriority = r.priority
    } else {
      groups[groups.length - 1].push(r.key)
    }
  }
  return groups
}

/**
 * Walk priority groups in order, taking `draw` from product balances. Within an
 * active group, withdrawals are pro-rata by balance. Mutates `balances`. The
 * `onTaken` callback fires once per product with the amount drawn from it —
 * deterministic engine uses it to track gross-draw ledgers and lifetime
 * withdrawal tax; Monte Carlo only needs the resulting balances and shortfall.
 *
 * Returns the shortfall (positive when the requested draw couldn't be filled),
 * which callers compare against a scale-sensitive threshold to flag depletion.
 */
export function drainFromGroups(
  balances: Record<ProductKey, number>,
  groups: ProductKey[][],
  draw: number,
  onTaken?: (key: ProductKey, taken: number) => void,
): number {
  let remaining = draw
  for (const group of groups) {
    if (remaining <= 1e-9) break
    let groupTotal = 0
    for (const k of group) groupTotal += balances[k]
    if (groupTotal <= 1e-9) continue
    const take = Math.min(remaining, groupTotal)
    const ratio = take / groupTotal
    for (const k of group) {
      const taken = balances[k] * ratio
      balances[k] -= taken
      if (balances[k] < 0) balances[k] = 0
      onTaken?.(k, taken)
    }
    remaining -= take
  }
  return remaining
}
