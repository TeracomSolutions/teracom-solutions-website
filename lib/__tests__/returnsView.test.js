import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { RETURN_ACTIONS, actionBody, cleanPicks, nextActions } from '../returnsView.js';

await test('each status offers only its next steps', () => {
  assert.deepEqual(nextActions({ status: 'requested' }), ['approve', 'reject', 'cancel']);
  assert.deepEqual(nextActions({ status: 'approved' }), ['received', 'cancel']);
  assert.deepEqual(nextActions({ status: 'received', refund_id: null }), ['refund']);
  assert.deepEqual(nextActions({ status: 'received', refund_id: 'r1' }), []);
  for (const s of ['refund_pending', 'refunded', 'rejected', 'cancelled']) assert.deepEqual(nextActions({ status: s }), []);
});

await test('picked lines are whole numbers within what can come back', () => {
  assert.deepEqual(cleanPicks([{ line_id: 'a', quantity: '2.7' }, { line_id: 'b', quantity: -1 }, { line_id: '', quantity: 3 }]),
    [{ line_id: 'a', quantity: 2 }]);
  assert.deepEqual(cleanPicks([{ line_id: 'a', quantity: 5 }], { a: 2 }), [{ line_id: 'a', quantity: 2 }]);
  assert.deepEqual(cleanPicks([{ line_id: 'a', quantity: 1, restock: false }]), [{ line_id: 'a', quantity: 1, restock: false }]);
  assert.deepEqual(cleanPicks(null), []);
});

await test('each action sends only its own fields', () => {
  assert.deepEqual(actionBody('reject', { note: 'No', refund_freight: true }), { note: 'No' });
  assert.deepEqual(actionBody('approve', { note: 'Post it', refund_freight: 1 }), { note: 'Post it', refund_freight: true, lines: [] });
  assert.deepEqual(actionBody('received', { lines: [{ line_id: 'a', quantity: 1, restock: false }] }), { lines: [{ line_id: 'a', quantity: 1, restock: false }] });
  assert.equal(actionBody('cancel', {}), undefined);
  assert.deepEqual(RETURN_ACTIONS, ['approve', 'reject', 'received', 'refund', 'cancel']);
});

await test('no return step calls Stripe: the money only moves from the order page Approve', () => {
  for (const file of ['../../components/AdminReturns.js', '../../app/api/admin/returns/[returnId]/[action]/route.js', '../../lib/api/adminReturns.js']) {
    assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), 'utf8'), /stripe\.|from '@\/lib\/stripe'/);
  }
});
