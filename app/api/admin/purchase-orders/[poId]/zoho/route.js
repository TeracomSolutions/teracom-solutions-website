import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { fetchPurchaseOrderInZoho } from '@/lib/api/adminPurchaseOrders';

// The purchase order as Zoho holds it now, read only (backend 1.95.2).
export const GET = withAdminSession(async ({ token, params }) => NextResponse.json(await fetchPurchaseOrderInZoho(token, params.poId)));
