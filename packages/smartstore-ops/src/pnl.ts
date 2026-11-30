// Monthly P&L for a Naver SmartStore: per product, per month, and the
// "return to Max" verdict. Pure functions only (no I/O).

import type { PnlConfig, SalesLine } from './config'

export type ProductPnl = {
  month: string
  sku: string
  name: string
  quantity: number
  revenue: number
  cogs: number
  fee: number
  vat: number
  shipping: number
  adSpend: number
  netProfit: number
  // Net profit / revenue. null when there is no revenue.
  marginRate: number | null
}

export type MaxVerdict = 'RETURN_TO_MAX' | 'STAY_ON_PRO'

export type MonthlyPnl = {
  month: string
  revenue: number
  cogs: number
  fee: number
  vat: number
  shipping: number
  adSpend: number
  netProfit: number
  marginRate: number | null
  targetGap: number
  // How far net profit is below the target (0 when the target is met)
  shortfall: number
  verdict: MaxVerdict
  products: ProductPnl[]
}

function marginRate(netProfit: number, revenue: number): number | null {
  return revenue > 0 ? netProfit / revenue : null
}

export function calculateProductPnl(line: SalesLine, config: PnlConfig): ProductPnl {
  const revenue = line.unitPrice * line.quantity
  const cogs = line.unitCost * line.quantity
  const fee = Math.round(revenue * (line.feeRate ?? config.feeRate))
  const vat = Math.round(revenue * config.vatRate)
  const shipping = line.shippingPerUnit * line.quantity
  const netProfit = revenue - cogs - fee - vat - shipping - line.adSpend

  return {
    month: line.month,
    sku: line.sku,
    name: line.name,
    quantity: line.quantity,
    revenue,
    cogs,
    fee,
    vat,
    shipping,
    adSpend: line.adSpend,
    netProfit,
    marginRate: marginRate(netProfit, revenue),
  }
}

// Net profit at or above the target gap means the store pays for Max.
export function judgeMaxReturn(netProfit: number, targetGap: number): MaxVerdict {
  return netProfit >= targetGap ? 'RETURN_TO_MAX' : 'STAY_ON_PRO'
}

// Groups lines by month (ascending) and totals them.
export function calculateMonthlyPnl(lines: SalesLine[], config: PnlConfig): MonthlyPnl[] {
  const byMonth = new Map<string, ProductPnl[]>()
  for (const line of lines) {
    const products = byMonth.get(line.month) ?? []
    products.push(calculateProductPnl(line, config))
    byMonth.set(line.month, products)
  }

  return [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, products]) => {
      const sum = (pick: (p: ProductPnl) => number) =>
        products.reduce((total, p) => total + pick(p), 0)
      const revenue = sum((p) => p.revenue)
      const netProfit = sum((p) => p.netProfit)
      const targetGap = config.targetMonthlyGapKrw

      return {
        month,
        revenue,
        cogs: sum((p) => p.cogs),
        fee: sum((p) => p.fee),
        vat: sum((p) => p.vat),
        shipping: sum((p) => p.shipping),
        adSpend: sum((p) => p.adSpend),
        netProfit,
        marginRate: marginRate(netProfit, revenue),
        targetGap,
        shortfall: Math.max(0, targetGap - netProfit),
        verdict: judgeMaxReturn(netProfit, targetGap),
        products,
      }
    })
}
