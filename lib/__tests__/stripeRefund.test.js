import test from 'node:test';
import assert from 'node:assert/strict';

import { sendRefund } from '../stripeRefund.js';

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
