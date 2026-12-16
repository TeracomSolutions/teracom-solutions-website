import test from 'node:test';
import assert from 'node:assert/strict';

import { FlowRequest } from './zohoFlowSchema.js';

test('the freight item and standard freight are accepted when valid', () => {
  assert.ok(FlowRequest.safeParse({ po_freight_item_sku: 'TS-FREIGHT', po_freight_default_cents: 2500 }).success);
  assert.ok(FlowRequest.safeParse({}).success, 'both are optional');
});

test('a bad freight item or standard freight is refused (the route answers 400)', () => {
  assert.equal(FlowRequest.safeParse({ po_freight_item_sku: '   ' }).success, false);
  assert.equal(FlowRequest.safeParse({ po_freight_item_sku: 'x'.repeat(61) }).success, false);
  assert.equal(FlowRequest.safeParse({ po_freight_default_cents: -1 }).success, false);
  assert.equal(FlowRequest.safeParse({ po_freight_default_cents: 25.5 }).success, false);
  assert.equal(FlowRequest.safeParse({ po_freight_default_cents: 100001 }).success, false);
});
