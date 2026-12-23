import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { approveRefund, reportStripeResult } from '@/lib/api/adminRefunds';
import { stripe } from '@/lib/stripe';
import { sendRefund } from '@/lib/stripeRefund';

export const runtime = 'nodejs';

// Approve refund in Stripe (Robert, 2 December 2026: I press approve for the Stripe part). The backend locks the
// refund and says the payment and amount (the browser sends neither). Stripe is asked once; a refund already made for
// this record is reused, never made twice. The answer goes back to the backend, which records it in Zoho.
export const POST = withAdminSession(async ({ token, params }) => {
  const { stripe: approval } = await approveRefund(token, params.refundId);
  const result = await sendRefund(stripe, approval);
  return NextResponse.json(await reportStripeResult(token, params.refundId, result));
}, { fallback: 'Could not refund in Stripe.' });
