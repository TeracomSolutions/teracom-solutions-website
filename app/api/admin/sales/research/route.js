import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { fetchSalesResearch, startSalesResearch } from '@/lib/api/adminSales';

// Sales > Research runs (backend /staff/sales/research).
export const GET = withAdminSession(async ({ token }) => NextResponse.json(await fetchSalesResearch(token)));

export const POST = withAdminSession(async ({ req, token }) => {
  const body = (await req.json().catch(() => null)) || {};
  const topic = typeof body.topic === 'string' ? body.topic.slice(0, 80) : '';
  const places = Array.isArray(body.places) ? body.places.filter((p) => typeof p === 'string').slice(0, 20).map((p) => p.slice(0, 40)) : [];
  return NextResponse.json(await startSalesResearch(token, { topic, allow_paid: body.allow_paid === true, places }));
});
