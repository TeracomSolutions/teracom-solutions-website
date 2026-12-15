import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { markOrderShipped } from '@/lib/api/adminOrders';

// 15 December 2026 (Robert): marks the order shipped, with the tracking number when the supplier gave one.
export const POST = withAdminSession(async ({ req, token, params }) => {
  const body = await req.json().catch(() => ({}));
  const tracking = typeof body.tracking_number === 'string' ? body.tracking_number.slice(0, 200) : '';
  const carrier = typeof body.carrier === 'string' ? body.carrier.slice(0, 100) : '';
  return NextResponse.json(await markOrderShipped(token, params.orderId, tracking, carrier));
});
