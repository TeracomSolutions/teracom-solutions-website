import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

import { renewalAsSession } from '../orderFlowForward.js';

// 13 December 2026: the backend holds the one Zoho Books connection. The webhook asks the backend's order flow
// for the invoice (forwarding the paid session, or a renewal as one) and holds no Zoho keys of its own.
const webhook = readFileSync(new URL('../../app/api/webhooks/stripe/route.js', import.meta.url), 'utf8');

await test('the Stripe webhook makes no Zoho call and reads no Zoho key', () => {
  assert.doesNotMatch(webhook, /lib\/zoho|createZohoInvoice|createZohoContact|ZOHO_/);
  assert.equal(existsSync(new URL('../zoho.js', import.meta.url)), false);
  assert.doesNotMatch(readFileSync(new URL('../../.env.example', import.meta.url), 'utf8'), /^ZOHO_/m);
});

await test('a paid checkout and a renewal both go to the backend order flow', () => {
  assert.match(webhook, /await forwardToOrderFlow\(event\)/);
  assert.match(webhook, /forwardCheckoutSession\(renewalAsSession\(invoice, product, metadata\), eventId\)/);
  assert.match(webhook, /handleInvoicePaid\(event\.data\.object, event\.id\)/);
});

await test('a renewal is a session keyed on the Stripe invoice id with one renewal line', () => {
  const invoice = { id: 'in_1', amount_paid: 4900, currency: 'AUD', customer_email: 'a@b.au', customer_name: 'A B',
    payment_intent: { id: 'pi_9' }, subscription: 'sub_1', livemode: true };
  const s = renewalAsSession(invoice, { name: 'Managed IT', sku: 'MIT-1' }, { productId: 'mit', licenceId: 'L1' });
  assert.equal(s.id, 'in_1');
  assert.equal(s.payment_intent, 'pi_9');
  assert.equal(s.currency, 'aud');
  assert.equal(s.amount_total, 4900);
  assert.deepEqual(s.customer_details, { email: 'a@b.au', name: 'A B' });
  assert.deepEqual(s.metadata, { productId: 'mit', licenceId: 'L1', renewalOf: 'sub_1' });
  assert.equal(s.line_items.data.length, 1);
  const line = s.line_items.data[0];
  assert.equal(line.quantity, 1);
  assert.equal(line.price.unit_amount, 4900);
  assert.equal(line.price.product.metadata.sku, 'MIT-1');
  assert.equal(line.price.product.name, 'Managed IT — renewal');
});

await test('a renewal without an invoice id is refused', () => {
  assert.throws(() => renewalAsSession({}, { name: 'X' }), /no id/);
});
