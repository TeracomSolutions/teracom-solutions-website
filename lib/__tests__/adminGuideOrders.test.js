import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUIDE_SECTIONS } from '../adminGuide/index.js';

// Nothing on the server runs the order step retry on a schedule, so the guide must not promise it.
test('the Orders help says a failed step waits for a person to press Retry', () => {
  const store = GUIDE_SECTIONS.find((s) => s.id === 'store').markdown;
  const orders = store.split('### Orders\n')[1].split('\n### ')[0];
  assert.ok(!orders.includes('tried again by itself a few times'));
  assert.ok(orders.includes('A step that fails is not tried again by itself'));
  assert.ok(orders.includes('press **Retry**'));
});
