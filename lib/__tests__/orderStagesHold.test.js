import test from 'node:test';
import assert from 'node:assert/strict';

import { HOLD_LINE, HOLD_NOTE, RELEASE_BUTTON, stripView, stripWarning } from '../orderStages.js';

// Robert, 10 December 2026: order 303a740f, paid 27 November and held by the card fraud check, showed
// "Customer in Zoho: Waiting for you" with an Approve the backend refuses while it is held (409), Prepare on every
// later stage although only the next step can be prepared, and "Stuck: nothing has moved for a day".
const step = (key, state, name) => ({ key, state, action: name ? { kind: 'step', name } : null });
const STAGES = [
  { key: 'paid', state: 'done', action: null },
  step('customer', 'waiting', 'contact'),
  step('products', 'not_started', 'items'),
  { key: 'prices', state: 'not_started', action: null },
  step('invoice', 'not_started', 'invoice'),
  step('invoice_sent', 'not_started', 'mark_sent'),
  step('payment', 'not_started', 'payment'),
  { key: 'po_raised', state: 'not_started', action: null },
  { key: 'po_sent', state: 'not_started', action: null },
  { key: 'shipped', state: 'not_started', action: null },
  { key: 'complete', state: 'not_started', action: null },
];
const buttons = (view) => view.filter((s) => s.button).map((s) => [s.key, s.button.label]);

test('a held order says first: check it, then release the hold, and offers nothing else', () => {
  const view = stripView(STAGES, { held: true });
  assert.deepEqual(buttons(view), [['paid', 'Check it, then release the hold']]);
  assert.equal(view[0].state, 'done', 'Paid keeps its own state: the payment is done, the order waits');
  assert.equal(view[0].note, HOLD_NOTE);
  assert.match(HOLD_NOTE, /First check the payment in Stripe/);
  assert.match(HOLD_NOTE, /"I have checked it: release the hold"/);
  assert.match(HOLD_NOTE, /run in order/);
  assert.equal(view[0].button, RELEASE_BUTTON);
  assert.equal(RELEASE_BUTTON.href, '#order-hold', 'it goes to the hold card with the release button');
  assert.equal(stripWarning({ held: true, stuck: true }), HOLD_LINE, 'the hold, not "Stuck"');
  assert.equal(HOLD_LINE, 'On hold: check it, then release the hold');
});

test('once released, only the next step has its button, so the steps run in order', () => {
  assert.deepEqual(buttons(stripView(STAGES)), [['customer', 'Approve']]);
  const after = STAGES.map((s) => (s.key === 'customer' ? { ...s, state: 'done' } : s));
  assert.deepEqual(buttons(stripView(after)), [['products', 'Prepare']]);
  const failed = STAGES.map((s) => (s.key === 'customer' ? { ...s, state: 'failed' } : s));
  assert.deepEqual(buttons(stripView(failed)), [['customer', 'Retry']]);
  assert.equal(stripWarning({ held: false, stuck: true }), 'Stuck: nothing has moved for a day');
  assert.equal(stripWarning({}), '');
});

test('the supplier order panel is still offered beside the next step', () => {
  const withPos = STAGES.map((s) => (s.key === 'po_raised' ? { ...s, state: 'waiting', action: { kind: 'purchase_orders' } } : s));
  assert.deepEqual(buttons(stripView(withPos)), [['customer', 'Approve'], ['po_raised', 'Open supplier orders']]);
  assert.deepEqual(stripView(null), []);
});

test('with everything before it done, Supplier order raised links down to the supplier orders (15 Dec 2026)', () => {
  const upTo = STAGES.findIndex((s) => s.key === 'po_raised');
  const ready = STAGES.map((s, i) => (i < upTo ? { ...s, state: 'done', action: null } : { ...s, action: null }));
  assert.deepEqual(buttons(stripView(ready)), [['po_raised', 'Go to supplier purchase orders']]);
});

test('shipped and complete buttons (15 Dec 2026)', () => {
  const upTo = STAGES.findIndex((s) => s.key === 'shipped');
  const ready = STAGES.map((s, i) => (i < upTo ? { ...s, state: 'done', action: null } : s.key === 'shipped' ? { ...s, action: { kind: 'ship' } } : s.key === 'complete' ? { ...s, action: null } : s));
  assert.deepEqual(buttons(stripView(ready)), [['shipped', 'Mark shipped']]);
  const shipped = ready.map((s) => (s.key === 'shipped' ? { ...s, state: 'done', action: { kind: 'tracking' } } : s.key === 'complete' ? { ...s, action: { kind: 'complete' } } : s));
  assert.deepEqual(buttons(stripView(shipped)), [['shipped', 'Add tracking'], ['complete', 'Mark complete']]);
});
