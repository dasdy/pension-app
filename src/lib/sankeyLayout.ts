import { getCountry } from './countries'
import type { CurrencyDef } from './countries/types'
import { resolveYearBenefits } from './contributionBenefits'
import { msg, type MsgDescriptor } from './msg'
import type { AppState, Summary } from './types'

// SVG canvas geometry. Shared with the rendering component via the layout it returns.
/** The widest viewBox; a wider card centres the SVG at this width (`.sankey-figure svg`). */
export const W = 1180
export const H = 520
export const PAD = { top: 50, bottom: 30 }
// The salary column's labels are right-aligned to the left of its node and need about 180
// units in the longest language (uk "4 080 Kč/міс інвестовано"); the income column's labels
// sit to the right of its node and need about 150 (220 with the margin to the card edge).
const COL_SALARY_X = 210
const NODE_WIDTH = 18
const INCOME_LABEL_ROOM = 220
/**
 * The products column's labels sit to the right of its node, over the product → income
 * ribbons, and the "automatic →" caption sits left of the income column: together they need
 * about 330 units between the products node and the income column. The salary → product
 * ribbons need at least 120.
 */
const PRODUCTS_RIGHT_MIN = 330
const PRODUCTS_LEFT_MIN = 120
/** Share of the room between the salary and income columns that goes right of the products column. */
const PRODUCTS_RIGHT_SHARE = 400 / 732
/**
 * The narrowest viewBox the three-column layout fits at 1 unit = 1px. The component renders the
 * SVG 1:1 at its measured width (so text is never drawn below 12px), and below this width it
 * switches to the stacked mobile layout instead.
 */
export const SANKEY_MIN_W =
  COL_SALARY_X + NODE_WIDTH + PRODUCTS_LEFT_MIN + PRODUCTS_RIGHT_MIN + INCOME_LABEL_ROOM
const MIN_NODE_H = 8

/** The x of each column's node for a viewBox `width` units wide (clamped to [SANKEY_MIN_W, W]). */
export function sankeyColumns(width: number = W) {
  const w = Math.min(W, Math.max(SANKEY_MIN_W, width))
  const incomeX = w - INCOME_LABEL_ROOM
  const room = incomeX - (COL_SALARY_X + NODE_WIDTH)
  const right = Math.min(
    room - PRODUCTS_LEFT_MIN,
    Math.max(PRODUCTS_RIGHT_MIN, room * PRODUCTS_RIGHT_SHARE),
  )
  return { width: w, salaryX: COL_SALARY_X, productsX: incomeX - right, incomeX }
}

/** Gap between two stacked nodes in the products and income columns. */
const NODE_GAP = 10
/**
 * Vertical room a node label needs: a name and a value on two 14-unit lines, plus breathing
 * space. Every node in the products and income columns reserves at least this much, so the
 * label of a node only a few units tall can't print over its neighbour's.
 */
export const LABEL_SLOT_H = 36

/** A stacked node's vertical position. */
export interface NodeSlot {
  y: number
  h: number
}

/**
 * Stacks one column of nodes from `top` down within `height`. Node heights stay proportional to
 * `values` (floored at `MIN_NODE_H`); only the gaps grow, so that each node's top is at least
 * `LABEL_SLOT_H` below the previous one. The scale is the largest that still fits, found by
 * bisection (the used height is monotone in the scale).
 */
export function stackColumn(values: number[], top: number, height: number): NodeSlot[] {
  if (values.length === 0) return []
  const heightAt = (scale: number) => values.map((v) => Math.max(MIN_NODE_H, v * scale))
  const used = (scale: number) =>
    heightAt(scale).reduce(
      (a, h, i) =>
        a +
        (i < values.length - 1 ? Math.max(h + NODE_GAP, LABEL_SLOT_H) : Math.max(h, LABEL_SLOT_H)),
      0,
    )
  const total = values.reduce((a, v) => a + v, 0)
  // `hi` can't fit (the nodes alone fill `height`, before any gap); `lo` = 0 is the fallback.
  let lo = 0
  let hi = total > 0 ? height / total : 0
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2
    if (used(mid) <= height) lo = mid
    else hi = mid
  }
  let y = top
  return heightAt(lo).map((h) => {
    const slot = { y, h }
    y += Math.max(h + NODE_GAP, LABEL_SLOT_H)
    return slot
  })
}

/** Cubic-bezier ribbon between two stacked nodes (left edge `x1`, right edge `x2`). */
export function flowPath(x1: number, y1: number, h1: number, x2: number, y2: number, h2: number) {
  const cx1 = x1 + (x2 - x1) * 0.5
  const top = `M ${x1} ${y1} C ${cx1} ${y1} ${cx1} ${y2} ${x2} ${y2}`
  const bot = `L ${x2} ${y2 + h2} C ${cx1} ${y2 + h2} ${cx1} ${y1 + h1} ${x1} ${y1 + h1} Z`
  return `${top} ${bot}`
}

/** A product (middle-column) node: where money grows. */
export interface ProductNode {
  key: string
  accent: string
  /** Catalog key of the product's short name. */
  shortNameKey: string
  /** Own contribution + state bonus + tax refund flowing in per month. */
  inflow: number
  /** Projected future value at retirement (real or nominal per `realMode`). */
  fv: number
  y: number
  h: number
}

/** A retirement-income (right-column) node: a product draw or the state pension. */
export interface IncomeNode {
  key: string
  value: number
  color: string
  label: MsgDescriptor
  y: number
  h: number
}

/** A salary/bonus → product ribbon. `variant` selects the colour at render time. */
export interface LeftMidFlow {
  key: string
  variant: 'salary' | 'bonus'
  accent: string
  x1: number
  y1: number
  h1: number
  x2: number
  y2: number
  h2: number
}

/** A product → retirement-income ribbon. */
export interface MidRightFlow {
  key: string
  accent: string
  x1: number
  y1: number
  h1: number
  x2: number
  y2: number
  h2: number
}

export interface SankeyLayout {
  currency: CurrencyDef
  /** viewBox width: the measured width clamped to [SANKEY_MIN_W, W]. */
  width: number
  colSalaryX: number
  colProductsX: number
  colIncomeX: number
  nodeWidth: number
  totalOwnContrib: number
  totalBonus: number
  salaryNodeY: number
  salaryNodeH: number
  stateBonusNodeY: number
  stateBonusNodeH: number
  products: ProductNode[]
  incomeNodes: IncomeNode[]
  /** The 'state' income node, if the state pension contributes any income. */
  stateNode: IncomeNode | undefined
  leftMidFlows: LeftMidFlow[]
  midRightFlows: MidRightFlow[]
}

/** One product's monthly inflow split and its projected value at retirement. */
export interface SankeyProductFlow {
  key: string
  accent: string
  /** Catalog key of the product's short name. */
  shortNameKey: string
  /** Own monthly contribution from salary. */
  own: number
  /** State bonus + employer match per month. */
  bonus: number
  /** Tax refund per month (feeds the product, but comes from neither source node). */
  taxRefund: number
  /** `own + bonus + taxRefund`. */
  inflow: number
  /** Projected future value at retirement (real or nominal per `realMode`). */
  fv: number
}

/** One retirement-income source: a product's share of the net draw, or the state pension. */
export interface SankeyIncome {
  key: string
  kind: 'product' | 'state'
  value: number
  /** Product accent; undefined for the state pension (each renderer picks its own ink). */
  accent?: string
  label: MsgDescriptor
}

/** The Sankey's money model, independent of geometry. */
export interface SankeyFlows {
  currency: CurrencyDef
  /** Products with a positive inflow, in country order. */
  products: SankeyProductFlow[]
  totalOwnContrib: number
  totalBonus: number
  /**
   * Income sources with a positive value: products first (country order), then the state
   * pension. A product can draw income without a current inflow (an existing balance and no
   * contribution), so this list is not limited to `products`.
   */
  incomes: SankeyIncome[]
}

/**
 * The money flowing through the Sankey, shared by the desktop `MoneyFlowSankey` (via
 * `computeSankeyLayout`) and the `MobileSankey`. Income is split by actual lifetime draws
 * (`grossDrawsByProduct*`), not retirement-day balance share, since under taxableFirst /
 * taxEfficient sequencing the two diverge.
 */
export function sankeyFlows(state: AppState, summary: Summary): SankeyFlows {
  const country = getCountry(state.countryId)
  const yearBenefits = resolveYearBenefits(state, 0)
  const fvMap = state.realMode ? summary.fvByProductReal : summary.fvByProduct

  const all: SankeyProductFlow[] = country.products.map((p) => {
    const b = yearBenefits?.byProduct[p.key]
    const own = state.products[p.key]?.monthly ?? 0
    const bonus = b ? b.stateBonusMonthly + b.employerMatchMonthly : 0
    const taxRefund = b ? b.taxRefundMonthly : 0
    return {
      key: p.key,
      accent: p.accent,
      shortNameKey: p.shortNameKey,
      own,
      bonus,
      taxRefund,
      inflow: own + bonus + taxRefund,
      fv: fvMap[p.key] ?? 0,
    }
  })

  const afterTax = state.realMode ? summary.afterTaxReal : summary.afterTaxNom
  const drawByProduct = state.realMode
    ? summary.grossDrawsByProductReal
    : summary.grossDrawsByProductNom
  const totalDraw = Object.values(drawByProduct).reduce((a, b) => a + b, 0)
  const stateIncome = state.realMode ? summary.stateReal : summary.stateNom

  const incomes: SankeyIncome[] = all
    .map((p): SankeyIncome => ({
      key: p.key,
      kind: 'product',
      value: totalDraw > 0 ? ((drawByProduct[p.key] ?? 0) / totalDraw) * afterTax : 0,
      accent: p.accent,
      label: msg(p.shortNameKey),
    }))
    .filter((n) => n.value > 0)
  if (stateIncome > 0) {
    incomes.push({
      key: 'state',
      kind: 'state',
      value: stateIncome,
      label: msg('charts:sankey.statePension'),
    })
  }

  return {
    currency: country.currency,
    products: all.filter((p) => p.inflow > 0),
    totalOwnContrib: all.reduce((a, p) => a + p.own, 0),
    totalBonus: all.reduce((a, p) => a + p.bonus, 0),
    incomes,
  }
}

/**
 * Desktop geometry for the money-flow Sankey: positions the `sankeyFlows` nodes in three
 * columns of a viewBox `width` units wide (see `sankeyColumns`) and builds the ribbons. React-free so the node-height scaling and the
 * salary-vs-bonus portion split are unit-testable.
 */
export function computeSankeyLayout(
  state: AppState,
  summary: Summary,
  width: number = W,
): SankeyLayout {
  const cols = sankeyColumns(width)
  const { productsX, incomeX } = cols
  const flows = sankeyFlows(state, summary)
  const { currency, totalOwnContrib, totalBonus } = flows
  const visibleProducts = flows.products

  const usableH = H - PAD.top - PAD.bottom

  const totalLeft = totalOwnContrib + totalBonus
  const salaryNodeH = Math.max(40, (totalOwnContrib / Math.max(totalLeft, 1)) * usableH * 0.92)
  const stateBonusNodeH =
    totalBonus > 0 ? Math.max(20, (totalBonus / Math.max(totalLeft, 1)) * usableH * 0.92) : 0
  const salaryNodeY = PAD.top
  const stateBonusNodeY = salaryNodeY + salaryNodeH + 24

  const midSlots = stackColumn(
    visibleProducts.map((p) => p.inflow),
    PAD.top,
    usableH,
  )
  const productLayout: Record<string, NodeSlot> = {}
  visibleProducts.forEach((p, i) => {
    productLayout[p.key] = midSlots[i]
  })

  const rightNodeDefs = flows.incomes.map((n) => ({
    key: n.key,
    value: n.value,
    color: n.accent ?? '#1f1d1a',
    label: n.label,
  }))
  const rightSlots = stackColumn(
    rightNodeDefs.map((n) => n.value),
    PAD.top,
    usableH,
  )
  const incomeNodes: IncomeNode[] = rightNodeDefs.map((n, i) => ({ ...n, ...rightSlots[i] }))
  const rightLayout: Record<string, NodeSlot> = {}
  incomeNodes.forEach((n) => {
    rightLayout[n.key] = { y: n.y, h: n.h }
  })

  const leftMidFlows: LeftMidFlow[] = []
  let salaryCursor = salaryNodeY
  let bonusCursor = stateBonusNodeY
  visibleProducts.forEach((p) => {
    const ownVal = p.own
    const bonusVal = p.bonus
    const mid = productLayout[p.key]
    const totalInflow = ownVal + bonusVal
    const salPortion = totalInflow > 0 ? (ownVal / totalInflow) * mid.h : 0
    const bonusPortion = mid.h - salPortion
    if (ownVal > 0 && salPortion > 0) {
      const fromH = (ownVal / Math.max(totalOwnContrib, 1)) * salaryNodeH
      leftMidFlows.push({
        key: p.key,
        variant: 'salary',
        accent: p.accent,
        x1: COL_SALARY_X + NODE_WIDTH,
        y1: salaryCursor,
        h1: fromH,
        x2: productsX,
        y2: mid.y,
        h2: salPortion,
      })
      salaryCursor += fromH
    }
    if (bonusVal > 0 && bonusPortion > 0 && totalBonus > 0) {
      const fromH = (bonusVal / Math.max(totalBonus, 1)) * stateBonusNodeH
      leftMidFlows.push({
        key: p.key,
        variant: 'bonus',
        accent: p.accent,
        x1: COL_SALARY_X + NODE_WIDTH,
        y1: bonusCursor,
        h1: fromH,
        x2: productsX,
        y2: mid.y + salPortion,
        h2: bonusPortion,
      })
      bonusCursor += fromH
    }
  })

  const products: ProductNode[] = visibleProducts.map((p) => ({
    key: p.key,
    accent: p.accent,
    shortNameKey: p.shortNameKey,
    inflow: p.inflow,
    fv: p.fv,
    y: productLayout[p.key].y,
    h: productLayout[p.key].h,
  }))

  const midRightFlows: MidRightFlow[] = visibleProducts
    .filter((p) => rightLayout[p.key])
    .map((p) => {
      const mid = productLayout[p.key]
      const right = rightLayout[p.key]
      return {
        key: p.key,
        accent: p.accent,
        x1: productsX + NODE_WIDTH,
        y1: mid.y,
        h1: mid.h,
        x2: incomeX,
        y2: right.y,
        h2: right.h,
      }
    })

  return {
    currency,
    width: cols.width,
    colSalaryX: COL_SALARY_X,
    colProductsX: productsX,
    colIncomeX: incomeX,
    nodeWidth: NODE_WIDTH,
    totalOwnContrib,
    totalBonus,
    salaryNodeY,
    salaryNodeH,
    stateBonusNodeY,
    stateBonusNodeH,
    products,
    incomeNodes,
    stateNode: incomeNodes.find((n) => n.key === 'state'),
    leftMidFlows,
    midRightFlows,
  }
}
