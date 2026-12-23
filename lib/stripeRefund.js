// What an approved refund asks Stripe, and what the answer means. The Stripe client is passed in, so the plain Node
// test runner can load this file with a stand-in.
import { existingStripeRefund, stripeRefundParams } from './refundView.js';

const answer = (refund) => ({
  id: refund.id, status: refund.status, amount: refund.amount, ...(refund.failure_reason ? { error: refund.failure_reason } : {}),
});

/**
 * Refund in Stripe. A refund already made for this record is reused, and the approval's own key goes with the request,
 * so Stripe makes one refund however often the same approval is sent (https://docs.stripe.com/api/idempotent_requests).
 */
export async function sendRefund(stripe, approval) {
  try {
    const listed = await stripe.refunds.list({ payment_intent: approval.payment_intent, limit: 100 });
    return answer(existingStripeRefund(listed.data, approval.refund_id)
      || await stripe.refunds.create(stripeRefundParams(approval), { idempotencyKey: approval.idempotency_key }));
  } catch (error) {
    return { status: 'failed', error: error instanceof Error ? error.message.slice(0, 400) : 'Stripe refused the refund' };
  }
}
