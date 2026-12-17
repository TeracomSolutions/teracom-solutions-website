import { z } from 'zod';

// What PUT /api/admin/connections/zoho-flow accepts (moved out of the route file so the real schema is tested,
// 16 Dec 2026).
export const FlowRequest = z.object({
  flow_enabled: z.boolean().optional(),
  writes_enabled: z.boolean().optional(),
  mode: z.enum(['preview', 'test']).optional(),
  functions: z.record(z.string().max(40), z.boolean()).optional(),
  po_tax_id: z.string().regex(/^[0-9]{1,30}$/).optional(),
  po_freight_account_id: z.string().regex(/^[0-9]{1,30}$/).optional(),
  po_freight_item_sku: z.string().trim().min(1).max(60).optional(),
  po_freight_default_cents: z.number().int().min(0).max(100000).optional(),
});
