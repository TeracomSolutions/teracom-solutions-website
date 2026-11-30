import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { fetchZohoCostAccounts } from '@/lib/api/adminZohoFlow';

// The cost accounts in Zoho Books, to choose the freight account for purchase orders (backend 1.95.0).
export const GET = withAdminSession(async ({ token }) => NextResponse.json(await fetchZohoCostAccounts(token)));
