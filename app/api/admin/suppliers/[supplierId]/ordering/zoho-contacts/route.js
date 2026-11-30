import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { backendFetch } from '@/lib/api/client';

// The people on the supplier's Zoho account, to choose who purchase orders go to (backend 1.96.0).
export const GET = withAdminSession(async ({ token, params }) =>
  NextResponse.json(await backendFetch(`/staff/suppliers/${encodeURIComponent(params.supplierId)}/ordering/zoho-contacts`, { token })));
