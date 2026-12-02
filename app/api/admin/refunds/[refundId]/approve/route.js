import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { approveRefund, reportStripeResult } from '@/lib/api/adminRefunds';
import { existingStripeRefund, stripeRefundParams } from '@/lib/refundView';
import { stripe } from '@/lib/stripe';

export const runtime = 'nodejs';

// Approve refund in Stripe (Robert, 2 December 2026: I press approve for the Stripe part). The backend locks the
// refund and says the payment and amount (the browser sends neither). Stripe is asked once; a refund already made for
// this record is reused, never made twice. The answer goes back to the backend, which records it in Zoho.
export const POST = withAdminSession(async ({ token, params }) => {
  const { stripe: approval } = await approveRefund(token, params.refundId);
  let result;
  try {
    const listed = await stripe.refunds.list({ payment_intent: approval.payment_intent, limit: 100 });
    const refund = existingStripeRefund(listed.data, approval.refund_id) || await stripe.refunds.create(stripeRefundParams(approval));
    result = { id: refund.id, status: refund.status, amount: refund.amount };
    if (refund.failure_reason) result.error = refund.failure_reason;
  } catch (error) {
    result = { status: 'failed', error: error instanceof Error ? error.message.slice(0, 400) : 'Stripe refused the refund' };
  }
  return NextResponse.json(await reportStripeResult(token, params.refundId, result));
}, { fallback: 'Could not refund in Stripe.' });
