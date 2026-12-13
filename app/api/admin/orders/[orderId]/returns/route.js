import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { fetchOrderReturns, raiseReturn } from '@/lib/api/adminReturns';
import { cleanPicks } from '@/lib/returnsView';

// Returns on one order: GET what can come back, POST a return raised by staff.
export const GET = withAdminSession(async ({ token, params }) => NextResponse.json(await fetchOrderReturns(token, params.orderId)));

export const POST = withAdminSession(async ({ req, token, params }) => {
  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === 'string' ? body.reason.slice(0, 1000) : '';
  return NextResponse.json(await raiseReturn(token, params.orderId, { lines: cleanPicks(body.lines), reason }));
});
