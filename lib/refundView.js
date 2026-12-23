// The Refunds panel on the order page (Robert, 2 December 2026). Pure, so the plain Node test runner can load it.

export const REFUND_ACTIONS = ['credit-note', 'zoho-refund', 'cancel'];

const STATUS = {
  awaiting_approval: 'Waiting for you to approve the refund in Stripe',
  approving: 'Sent to Stripe: waiting for the answer',
  stripe_unknown: 'Not known whether Stripe refunded it',
  refunded: 'Refunded',
  stripe_failed: 'Stripe did not refund it',
  cancelled: 'Cancelled',
};

const CREDIT_NOTE = {
  done: 'Credit note in Zoho',
  preview: 'Not sent to Zoho (the order flow is in preview or Zoho writes are off)',
  not_needed: 'No credit note needed (the order has no Zoho invoice)',
  failed: 'Credit note not made',
  voided: 'Credit note voided in Zoho',
};

const ZOHO_REFUND = {
  done: 'Refund recorded in Zoho',
  preview: 'Refund not sent to Zoho (preview or Zoho writes off)',
  not_needed: 'Nothing to record in Zoho',
  failed: 'Refund not recorded in Zoho',
};

export function refundStatusLabel(status) {
  return STATUS[status] || String(status || '');
}

export function refundStatusTone(status) {
  if (status === 'refunded') return 'good';
  if (status === 'stripe_failed') return 'bad';
  if (status === 'cancelled') return 'muted';
  return 'warn';
}

export function creditNoteLabel(refund) {
  const label = CREDIT_NOTE[refund?.creditnote_status] || '';
  return refund?.creditnote_status === 'done' && refund.zoho_creditnote_number ? `${label} ${refund.zoho_creditnote_number}` : label;
}

export function zohoRefundLabel(refund) {
  return ZOHO_REFUND[refund?.zoho_refund_status] || '';
}

/** Which buttons a refund shows. */
export function refundButtons(refund) {
  const s = refund?.status;
  const waiting = s === 'awaiting_approval' || s === 'stripe_failed';
  return {
    approve: waiting && refund.creditnote_status !== 'failed',
    creditNote: s === 'awaiting_approval' && refund.creditnote_status === 'failed',
    zohoRefund: s === 'refunded' && refund.zoho_refund_status === 'failed',
    cancel: waiting,
  };
}

/** What to offer while Stripe's answer is missing: look it up, and once it is recorded as unknown, ask again. */
export function unsettledButtons(refund) {
  return { check: ['approving', 'stripe_unknown'].includes(refund?.status), askAgain: refund?.status === 'stripe_unknown' };
}

/** The amount a refund form adds up to, as the backend works it out (never more than is left). */
export function plannedCents(refundable, picks, freight) {
  if (!refundable) return 0;
  const byId = Object.fromEntries((refundable.lines || []).map((l) => [l.line_id, l]));
  let total = 0;
  for (const [lineId, qty] of Object.entries(picks || {})) {
    const line = byId[lineId];
    const n = Math.max(0, Math.min(Number(qty) || 0, line ? line.quantity : 0));
    if (line) total += n * line.unit_cents;
  }
  if (freight) total += refundable.freight_cents || 0;
  return Math.min(total, refundable.remaining_cents || 0);
}

/** Every line at what is left, with the freight: the whole order. */
export function fullPicks(refundable) {
  return Object.fromEntries((refundable?.lines || []).map((l) => [l.line_id, l.quantity]));
}

/** What the backend's approval says to send to Stripe. */
export function stripeRefundParams(approval) {
  return {
    payment_intent: approval.payment_intent,
    amount: approval.amount_cents,
    reason: 'requested_by_customer',
    metadata: { teracom_refund_id: approval.refund_id },
  };
}

/** A refund already made in Stripe for this record (a retry after a lost answer must not refund twice). */
export function existingStripeRefund(list, refundId) {
  return (list || []).find((r) => r?.metadata?.teracom_refund_id === refundId && !['failed', 'canceled'].includes(r.status)) || null;
}
