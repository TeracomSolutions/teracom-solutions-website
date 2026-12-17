import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { markOrderComplete } from '@/lib/api/adminOrders';

// 15 December 2026 (Robert): marks the order complete once the customer has had delivery.
export const POST = withAdminSession(async ({ req, token, params }) => {
  return NextResponse.json(await markOrderComplete(token, params.orderId));
});
