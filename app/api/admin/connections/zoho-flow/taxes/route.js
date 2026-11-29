import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { fetchZohoTaxes } from '@/lib/api/adminZohoFlow';

// The GST codes in Zoho Books, to choose the one for purchase orders (backend 1.93.2).
export const GET = withAdminSession(async ({ token }) => NextResponse.json(await fetchZohoTaxes(token)));
