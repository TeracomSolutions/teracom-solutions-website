// What an approved refund asks Stripe, and what the answer means. The Stripe client is passed in, so the plain Node
// test runner can load this file with a stand-in.
import { existingStripeRefund, stripeRefundParams } from './refundView.js';

const SETTLED = ['succeeded', 'pending', 'failed', 'canceled'];

// The errors where Stripe itself refused the request. Any other one (no connection, a timeout, a fault at Stripe) leaves
// it unknown whether the money went back (https://docs.stripe.com/error-low-level), and is never called a refusal.
const REFUSALS = ['StripeCardError', 'StripeInvalidRequestError'];

// The first request with this key is still being worked on, so it can still go through, whatever type the error has.
const stillWorking = (error) => error?.statusCode === 409 || error?.code === 'idempotency_key_in_use';

const text = (error, otherwise) => (error instanceof Error && error.message ? error.message.slice(0, 400) : otherwise);
const unknown = (error) => ({ status: 'unknown', error: text(error, 'No answer from Stripe') });

function answer(refund) {
  if (!SETTLED.includes(refund?.status)) {
    return { status: 'unknown', error: `Stripe answered ${refund?.status || 'without a status'} for refund ${refund?.id || 'without a number'}` };
  }
  return { id: refund.id, status: refund.status, amount: refund.amount, ...(refund.failure_reason ? { error: refund.failure_reason } : {}) };
}

/**
 * The refund that answers this approval: one that went through for the record, otherwise the failed or cancelled one this
 * very approval made. That one names its approval; one from an earlier approval is no answer to this one. Without it the
 * approval sent again would get Stripe's first answer replayed, and a refund that has since failed would look paid.
 */
async function alreadyMade(stripe, approval) {
  const { data } = await stripe.refunds.list({ payment_intent: approval.payment_intent, limit: 100 });
  const key = approval.idempotency_key;
  return existingStripeRefund(data, approval.refund_id) || (data || []).find((r) => key && r?.metadata?.teracom_approval === key) || null;
}

function refundParams(approval) {
  const params = stripeRefundParams(approval);
  return { ...params, metadata: { ...params.metadata, teracom_approval: approval.idempotency_key } };
}

/**
 * Refund in Stripe. A refund already made for this record is reused, and the approval's own key goes with the request,
 * so Stripe makes one refund however often the same approval is sent (https://docs.stripe.com/api/idempotent_requests).
 */
export async function sendRefund(stripe, approval) {
  let made;
  try {
    made = await alreadyMade(stripe, approval);
  } catch (error) {
    return unknown(error); // an earlier send of this approval may have gone through
  }
  if (made) return answer(made);
  try {
    return answer(await stripe.refunds.create(refundParams(approval), { idempotencyKey: approval.idempotency_key }));
  } catch (error) {
    return REFUSALS.includes(error?.type) && !stillWorking(error) ? { status: 'failed', error: text(error, 'Stripe refused the refund') } : unknown(error);
  }
}

/** Look up in Stripe a refund whose answer was lost. Only looks: it never makes one. */
export async function checkRefund(stripe, approval) {
  try {
    const made = await alreadyMade(stripe, approval);
    return made ? answer(made) : { status: 'not_found' };
  } catch (error) {
    return unknown(error);
  }
}
