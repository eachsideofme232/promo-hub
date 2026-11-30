// SmartStore P&L settings and input schemas
// Rates and the target gap live in config/config.json, never in code.

import { z } from 'zod'

const rateSchema = z.number().min(0).max(1)

export const pnlConfigSchema = z.object({
  // Naver fee as a share of the selling price. Confirm against the official
  // Naver SmartStore seller-center fee guide before use.
  feeRate: rateSchema,
  // VAT burden as a share of the selling price (0 = ignore tax)
  vatRate: rateSchema.default(0),
  // Monthly price gap between Claude Max and Pro, in KRW
  targetMonthlyGapKrw: z.number().nonnegative(),
})

export const salesLineSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must be YYYY-MM'),
  sku: z.string().min(1),
  name: z.string().min(1),
  unitPrice: z.number().nonnegative(),
  quantity: z.number().int().nonnegative(),
  unitCost: z.number().nonnegative(),
  // Shipping cost the seller pays per unit sold (0 if the buyer pays)
  shippingPerUnit: z.number().nonnegative().default(0),
  // Ad spend attributed to this product for the month
  adSpend: z.number().nonnegative().default(0),
  // Optional per-line override of config.feeRate
  feeRate: rateSchema.optional(),
})

export const pnlInputSchema = z.object({
  lines: z.array(salesLineSchema),
})

export type PnlConfig = z.infer<typeof pnlConfigSchema>
export type SalesLine = z.infer<typeof salesLineSchema>
export type PnlInput = z.infer<typeof pnlInputSchema>
