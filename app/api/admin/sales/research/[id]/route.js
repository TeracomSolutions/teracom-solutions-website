import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { deleteSalesResearch, fetchSalesResearchRun } from '@/lib/api/adminSales';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const GET = withAdminSession(async ({ token, params }) => {
  if (!UUID.test(params.id || '')) return NextResponse.json({ error: 'That research run was not found.' }, { status: 404 });
  return NextResponse.json(await fetchSalesResearchRun(token, params.id));
});

export const DELETE = withAdminSession(async ({ token, params }) => {
  if (!UUID.test(params.id || '')) return NextResponse.json({ error: 'That research run was not found.' }, { status: 404 });
  return NextResponse.json(await deleteSalesResearch(token, params.id));
});
