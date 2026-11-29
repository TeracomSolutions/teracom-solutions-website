import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { updatePurchaseOrder } from '@/lib/api/adminPurchaseOrders';

// Update in Zoho: rewrites a draft purchase order with the supplier's current settings (backend 1.94.0).
export const POST = withAdminSession(async ({ token, params }) => NextResponse.json(await updatePurchaseOrder(token, params.poId)));
