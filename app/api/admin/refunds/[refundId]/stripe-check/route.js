import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { fetchStripeCheck, reportStripeResult } from '@/lib/api/adminRefunds';
import { stripe } from '@/lib/stripe';
import { checkRefund } from '@/lib/stripeRefund';

export const runtime = 'nodejs';

// Check in Stripe: the answer to a refund was lost, so look it up and record what is there. Never makes a refund.
export const POST = withAdminSession(async ({ token, params }) => {
  const { stripe: sent } = await fetchStripeCheck(token, params.refundId);
  const result = await checkRefund(stripe, sent);
  return NextResponse.json(await reportStripeResult(token, params.refundId, result));
}, { fallback: 'Could not check the refund in Stripe.' });
