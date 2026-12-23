import test from 'node:test';
import assert from 'node:assert/strict';

import { refundButtons, plannedCents, fullPicks, stripeRefundParams, existingStripeRefund, creditNoteLabel, refundStatusLabel, refundStatusTone, unsettledButtons } from '../refundView.js';

const room = { remaining_cents: 30600, freight_cents: 2000, lines: [{ line_id: 'a', quantity: 2, unit_cents: 14300 }] };

test('the whole order adds up to what is left', () => {
  assert.equal(plannedCents(room, fullPicks(room), true), 30600);
  assert.equal(plannedCents(room, { a: 1 }, false), 14300);
  assert.equal(plannedCents(room, { a: 5 }, false), 28600);
  assert.equal(plannedCents({ ...room, remaining_cents: 100 }, { a: 2 }, true), 100);
});

test('Approve only once the credit note is sorted', () => {
  assert.equal(refundButtons({ status: 'awaiting_approval', creditnote_status: 'failed' }).approve, false);
  assert.equal(refundButtons({ status: 'awaiting_approval', creditnote_status: 'failed' }).creditNote, true);
  assert.equal(refundButtons({ status: 'awaiting_approval', creditnote_status: 'done' }).approve, true);
  assert.equal(refundButtons({ status: 'stripe_failed', creditnote_status: 'done' }).approve, true);
  assert.deepEqual(refundButtons({ status: 'refunded', zoho_refund_status: 'done' }), { approve: false, creditNote: false, zohoRefund: false, cancel: false });
  assert.equal(refundButtons({ status: 'refunded', zoho_refund_status: 'failed' }).zohoRefund, true);
});

test('Stripe gets the saved amount and our refund id', () => {
  assert.deepEqual(stripeRefundParams({ payment_intent: 'pi_1', amount_cents: 30600, refund_id: 'r1' }),
    { payment_intent: 'pi_1', amount: 30600, reason: 'requested_by_customer', metadata: { teracom_refund_id: 'r1' } });
});

test('a refund already in Stripe is found, a failed one is not', () => {
  const list = [{ id: 're_0', status: 'failed', metadata: { teracom_refund_id: 'r1' } }, { id: 're_1', status: 'succeeded', metadata: { teracom_refund_id: 'r1' } }];
  assert.equal(existingStripeRefund(list, 'r1').id, 're_1');
  assert.equal(existingStripeRefund(list, 'r2'), null);
});

test('labels', () => {
  assert.equal(creditNoteLabel({ creditnote_status: 'done', zoho_creditnote_number: 'CN-00012' }), 'Credit note in Zoho CN-00012');
  assert.match(refundStatusLabel('awaiting_approval'), /approve/);
});

test('a lost answer from Stripe can be checked, never approved afresh or cancelled', () => {
  for (const status of ['approving', 'stripe_unknown']) {
    assert.deepEqual(refundButtons({ status }), { approve: false, creditNote: false, zohoRefund: false, cancel: false });
    assert.equal(unsettledButtons({ status }).check, true);
  }
  assert.equal(unsettledButtons({ status: 'approving' }).askAgain, false);
  assert.equal(unsettledButtons({ status: 'stripe_unknown' }).askAgain, true);
  assert.deepEqual(unsettledButtons({ status: 'stripe_failed' }), { check: false, askAgain: false });
  assert.match(refundStatusLabel('stripe_unknown'), /not known/i);
  assert.equal(refundStatusTone('stripe_unknown'), 'warn');
});
