import test from 'node:test';
import assert from 'node:assert/strict';

import { parseFreight } from './supplierFreight.js';

test('a blank freight is allowed and means the standard freight (null)', () => {
  assert.deepEqual(parseFreight(''), { ok: true, cents: null });
  assert.deepEqual(parseFreight('   '), { ok: true, cents: null });
  assert.deepEqual(parseFreight(undefined), { ok: true, cents: null });
});

test('an amount becomes cents; 0 means no freight', () => {
  assert.deepEqual(parseFreight('25'), { ok: true, cents: 2500 });
  assert.deepEqual(parseFreight('$1,000.00'), { ok: true, cents: 100000 });
  assert.deepEqual(parseFreight('0'), { ok: true, cents: 0 });
});

test('a bad or out-of-range amount is refused', () => {
  assert.equal(parseFreight('abc').ok, false);
  assert.equal(parseFreight('-1').ok, false);
  assert.equal(parseFreight('1000.01').ok, false);
});
