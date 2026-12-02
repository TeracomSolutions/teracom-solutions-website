import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { refundAction } from '@/lib/api/adminRefunds';
import { REFUND_ACTIONS } from '@/lib/refundView';

// Make the credit note again, record the refund in Zoho again, or cancel a refund that has not gone through Stripe.
export const POST = withAdminSession(async ({ token, params }) => {
  if (!REFUND_ACTIONS.includes(params.action)) return NextResponse.json({ error: 'Unknown action' }, { status: 404 });
  return NextResponse.json(await refundAction(token, params.refundId, params.action));
});
