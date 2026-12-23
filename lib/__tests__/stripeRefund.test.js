import test from 'node:test';
import assert from 'node:assert/strict';

import * as refunds from '../stripeRefund.js';

const { sendRefund, checkRefund } = refunds;
const approval = { refund_id: 'r1', payment_intent: 'pi_1', amount_cents: 14300, idempotency_key: 'refund-r1-20261223T010203000001' };

/** A stand-in for Stripe: it keeps refunds, and answers a key it has seen with the refund it made the first time. */
function fakeStripe({ list, create } = {}) {
  const made = [];
  const byKey = new Map();
  const calls = { list: 0, create: [] };
  return {
    made,
    calls,
    refunds: {
      list: async () => { calls.list += 1; if (list) return list(made); return { data: [...made] }; },
      create: async (params, options) => {
        calls.create.push(options);
        const key = options?.idempotencyKey;
        if (!key || !byKey.has(key)) {
          const refund = { id: `re_${made.length + 1}`, status: 'succeeded', amount: params.amount, metadata: params.metadata };
          made.push(refund);
          if (key) byKey.set(key, refund);
        }
        const refund = key ? byKey.get(key) : made.at(-1);
        return create ? create(refund) : refund;
      },
    },
  };
}

test('two sends of one approval at the same moment make one refund', async () => {
  const stripe = fakeStripe({ list: async () => ({ data: [] }) }); // both looked before either was made
  const results = await Promise.all([sendRefund(stripe, approval), sendRefund(stripe, approval)]);
  assert.equal(stripe.made.length, 1);
  assert.deepEqual(results.map((r) => r.id), ['re_1', 're_1']);
});

test('the request carries the key the backend gave for this approval', async () => {
  const stripe = fakeStripe();
  assert.deepEqual(await sendRefund(stripe, approval), { id: 're_1', status: 'succeeded', amount: 14300 });
  assert.deepEqual(stripe.calls.create, [{ idempotencyKey: approval.idempotency_key }]);
});

test('a refund Stripe already holds for this record is reused', async () => {
  const stripe = fakeStripe();
  await sendRefund(stripe, approval);
  assert.equal((await sendRefund(stripe, { ...approval, idempotency_key: 'another' })).id, 're_1');
  assert.equal(stripe.made.length, 1);
});

const stripeError = (type, message = 'said Stripe') => Object.assign(new Error(message), { type });

test('a refund made whose answer was lost is unknown, and asking again finds the one refund', async () => {
  for (const type of ['StripeConnectionError', 'StripeAPIError', 'StripeRateLimitError', 'StripeAuthenticationError',
    'StripePermissionError', 'StripeIdempotencyError', undefined]) {
    let lost = true;
    const stripe = fakeStripe({ create: (refund) => { if (lost) throw stripeError(type); return refund; } });
    assert.deepEqual(await sendRefund(stripe, approval), { status: 'unknown', error: 'said Stripe' }, type);
    lost = false;
    assert.equal((await sendRefund(stripe, approval)).id, 're_1');
    assert.equal(stripe.made.length, 1);
  }
});

test('only a refusal by Stripe itself is a refusal', async () => {
  for (const type of ['StripeCardError', 'StripeInvalidRequestError']) {
    const stripe = fakeStripe({ create: () => { throw stripeError(type); } });
    assert.deepEqual(await sendRefund(stripe, approval), { status: 'failed', error: 'said Stripe' });
  }
});

test('the same key still being worked on is unknown, whatever type the error has', async () => {
  for (const sign of [{ statusCode: 409 }, { code: 'idempotency_key_in_use' }]) {
    const stripe = fakeStripe({ create: () => { throw Object.assign(stripeError('StripeInvalidRequestError'), sign); } });
    assert.deepEqual(await sendRefund(stripe, approval), { status: 'unknown', error: 'said Stripe' });
  }
});

test('nothing is sent when Stripe cannot say what is already there, and that is unknown', async () => {
  const stripe = fakeStripe({ list: () => { throw stripeError('StripeInvalidRequestError'); } });
  assert.equal((await sendRefund(stripe, approval)).status, 'unknown');
  assert.equal(stripe.made.length, 0);
});

test('a refund waiting on something is unknown, not paid', async () => {
  const stripe = fakeStripe({ create: (refund) => ({ ...refund, status: 'requires_action' }) });
  const result = await sendRefund(stripe, approval);
  assert.equal(result.status, 'unknown');
  assert.match(result.error, /requires_action.*re_1/);
});

test('the check finds the refund, says when there is none, and never makes one', async () => {
  const stripe = fakeStripe();
  assert.deepEqual(await checkRefund(stripe, approval), { status: 'not_found' });
  assert.equal(stripe.calls.create.length, 0);
  await sendRefund(stripe, approval);
  assert.deepEqual(await checkRefund(stripe, approval), { id: 're_1', status: 'succeeded', amount: 14300 });
  assert.equal(stripe.calls.create.length, 1);
  const down = fakeStripe({ list: () => { throw stripeError('StripeConnectionError'); } });
  assert.deepEqual(await checkRefund(down, approval), { status: 'unknown', error: 'said Stripe' });
});

for (const status of ['failed', 'canceled']) {
  test(`a refund of this approval that ${status} after its answer was lost is not called missing or paid`, async () => {
    const stripe = fakeStripe({ create: (refund) => ({ ...refund, status: 'succeeded' }) }); // Stripe replays its first answer
    await sendRefund(stripe, approval);
    Object.assign(stripe.made[0], { status, failure_reason: 'lost_or_stolen_card' });
    const told = { id: 're_1', status, amount: 14300, error: 'lost_or_stolen_card' };
    assert.deepEqual(await checkRefund(stripe, approval), told);
    assert.deepEqual(await sendRefund(stripe, approval), told);

    // approved again: a new key, so the old refund is not its answer and a new one is made
    const next = { ...approval, idempotency_key: 'refund-r1-20261224T010203000001' };
    assert.deepEqual(await checkRefund(stripe, next), { status: 'not_found' });
    assert.equal((await sendRefund(stripe, next)).id, 're_2');
    assert.equal((await checkRefund(stripe, next)).status, 'succeeded');
  });
}

test('a failed refund that does not name its approval is not taken as the answer', async () => {
  const stripe = fakeStripe({ list: () => ({ data: [{ id: 're_0', status: 'failed', metadata: { teracom_refund_id: 'r1' } }] }) });
  assert.deepEqual(await checkRefund(stripe, approval), { status: 'not_found' });
  assert.deepEqual(await checkRefund(stripe, { ...approval, idempotency_key: undefined }), { status: 'not_found' });
});
