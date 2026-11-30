import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { pnlConfigSchema, pnlInputSchema, type PnlConfig, type SalesLine } from './config'
import { calculateMonthlyPnl, calculateProductPnl, judgeMaxReturn } from './pnl'

const config: PnlConfig = { feeRate: 0.05, vatRate: 0, targetMonthlyGapKrw: 100000 }

const line: SalesLine = {
  month: '2026-12',
  sku: 'A',
  name: '상품 A',
  unitPrice: 20000,
  quantity: 10,
  unitCost: 9000,
  shippingPerUnit: 3000,
  adSpend: 20000,
}

describe('calculateProductPnl', () => {
  it('subtracts cost, fee, shipping and ad spend from revenue', () => {
    const result = calculateProductPnl(line, config)
    assert.equal(result.revenue, 200000)
    assert.equal(result.cogs, 90000)
    assert.equal(result.fee, 10000)
    assert.equal(result.shipping, 30000)
    assert.equal(result.netProfit, 50000)
    assert.ok(Math.abs((result.marginRate ?? NaN) - 0.25) < 1e-9)
  })

  it('applies VAT and a per-line fee override', () => {
    const result = calculateProductPnl(
      { ...line, feeRate: 0.1 },
      { ...config, vatRate: 0.015 }
    )
    assert.equal(result.fee, 20000)
    assert.equal(result.vat, 3000)
    assert.equal(result.netProfit, 37000)
  })

  it('returns a null margin when nothing was sold', () => {
    const result = calculateProductPnl({ ...line, quantity: 0 }, config)
    assert.equal(result.netProfit, -20000)
    assert.equal(result.marginRate, null)
  })
})

describe('judgeMaxReturn', () => {
  it('returns to Max only at or above the target gap', () => {
    assert.equal(judgeMaxReturn(100000, 100000), 'RETURN_TO_MAX')
    assert.equal(judgeMaxReturn(99999, 100000), 'STAY_ON_PRO')
  })
})

describe('calculateMonthlyPnl', () => {
  it('groups by month in ascending order and judges each month', () => {
    const months = calculateMonthlyPnl(
      [
        { ...line, month: '2027-01', quantity: 2, adSpend: 0 },
        line,
        { ...line, sku: 'B', name: '상품 B', quantity: 12, adSpend: 0 },
      ],
      config
    )

    assert.deepEqual(months.map((m) => m.month), ['2026-12', '2027-01'])

    const december = months[0]
    assert.equal(december.products.length, 2)
    // A: 50,000 + B: (240,000 - 108,000 - 12,000 - 36,000 = 84,000)
    assert.equal(december.netProfit, 134000)
    assert.equal(december.verdict, 'RETURN_TO_MAX')
    assert.equal(december.shortfall, 0)

    const january = months[1]
    assert.equal(january.netProfit, 14000)
    assert.equal(january.verdict, 'STAY_ON_PRO')
    assert.equal(january.shortfall, 86000)
  })

  it('returns an empty list for no lines', () => {
    assert.deepEqual(calculateMonthlyPnl([], config), [])
  })
})

describe('schemas', () => {
  const read = (path: string): unknown =>
    JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))

  it('accepts the bundled config and sample input', () => {
    const parsedConfig = pnlConfigSchema.parse(read('../config/config.json'))
    const input = pnlInputSchema.parse(read('../samples/2026-12.sample.json'))
    const months = calculateMonthlyPnl(input.lines, parsedConfig)
    assert.deepEqual(months.map((m) => m.month), ['2026-12', '2027-01'])
  })

  it('rejects a malformed month and an out-of-range rate', () => {
    assert.equal(pnlInputSchema.safeParse({ lines: [{ ...line, month: '2026-13' }] }).success, false)
    assert.equal(pnlConfigSchema.safeParse({ ...config, feeRate: 6.63 }).success, false)
  })
})
