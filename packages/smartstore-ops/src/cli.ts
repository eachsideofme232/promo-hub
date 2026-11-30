// CLI: npm run pnl -w @promohub/smartstore-ops -- <input.json> [config.json]

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pnlConfigSchema, pnlInputSchema } from './config'
import { calculateMonthlyPnl } from './pnl'

const won = (value: number) => `${new Intl.NumberFormat('ko-KR').format(value)}원`
const pct = (value: number | null) => (value === null ? '-' : `${(value * 100).toFixed(1)}%`)

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(resolve(path), 'utf8'))
}

const [inputPath, configPath = 'config/config.json'] = process.argv.slice(2)
if (!inputPath) {
  console.error('사용법: npm run pnl -w @promohub/smartstore-ops -- <input.json> [config.json]')
  process.exit(1)
}

const config = pnlConfigSchema.parse(readJson(configPath))
const input = pnlInputSchema.parse(readJson(inputPath))

for (const month of calculateMonthlyPnl(input.lines, config)) {
  console.log(`\n== ${month.month} ==`)
  console.table(
    month.products.map((p) => ({
      SKU: p.sku,
      상품: p.name,
      수량: p.quantity,
      매출: won(p.revenue),
      순익: won(p.netProfit),
      마진율: pct(p.marginRate),
    }))
  )
  console.log(
    `매출 ${won(month.revenue)} · 순익 ${won(month.netProfit)} · 마진율 ${pct(month.marginRate)}`
  )
  console.log(
    month.verdict === 'RETURN_TO_MAX'
      ? `Max 복귀 판정: 복귀 가능 (목표 ${won(month.targetGap)} 달성)`
      : `Max 복귀 판정: Pro 유지 (목표 ${won(month.targetGap)}까지 ${won(month.shortfall)} 부족)`
  )
}
