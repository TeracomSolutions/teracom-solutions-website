import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { COUPON_IN_USE_REASON, canDeleteCoupon, couponDeleteRefusal, deleteConfirmText } from '../couponEdit.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('only a code used 0 times can be deleted', () => {
  assert.equal(canDeleteCoupon({ code: 'SPECIAL100', redemptions: 0 }), true);
  assert.equal(canDeleteCoupon({ code: 'SPECIAL100', redemptions: '0' }), true);
  assert.equal(canDeleteCoupon({ code: 'SPECIAL100', redemptions: 1 }), false);
  assert.equal(canDeleteCoupon({ code: 'SPECIAL100', redemptions: 37 }), false);
});

test('a missing or odd use count never allows a delete', () => {
  assert.equal(canDeleteCoupon({ code: 'SPECIAL100' }), false);
  assert.equal(canDeleteCoupon({ code: 'SPECIAL100', redemptions: null }), false);
  assert.equal(canDeleteCoupon({ code: 'SPECIAL100', redemptions: '' }), false);
  assert.equal(canDeleteCoupon({ code: 'SPECIAL100', redemptions: 'lots' }), false);
  assert.equal(canDeleteCoupon(null), false);
});

test('the confirmation names the code and says it is for good', () => {
  assert.equal(deleteConfirmText({ code: 'SPECIAL100' }), 'Delete SPECIAL100? This cannot be undone.');
});

test('a backend 409 comes back as 409 with the plain reason', () => {
  assert.equal(COUPON_IN_USE_REASON, 'Used on orders: switch it off instead');
  assert.deepEqual(couponDeleteRefusal(409), { status: 409, error: COUPON_IN_USE_REASON });
  assert.deepEqual(couponDeleteRefusal(404), { status: 404, error: 'No such code.' });
  assert.deepEqual(couponDeleteRefusal(405), { status: 502, error: 'The coupon service cannot delete codes yet.' });
  assert.deepEqual(couponDeleteRefusal(0), { status: 502, error: 'Could not reach the coupon service.' });
  assert.deepEqual(couponDeleteRefusal(500), { status: 502, error: 'Could not reach the coupon service.' });
});

test('the admin call deletes one code by name on the coupon service', () => {
  const src = read('../api/adminCoupons.js');
  assert.match(src, /export async function deleteCoupon\(code\)/);
  assert.match(src, /\/internal\/coupons\/\$\{encodeURIComponent\(code\)\}`,\s*\{\s*method: 'DELETE'/);
});

test('the route needs write access and checks the use count before the backend', () => {
  const src = read('../../app/api/admin/coupons/route.js');
  const del = src.slice(src.indexOf('export async function DELETE'));
  assert.match(del, /couponAccess\('write'\)/);
  assert.ok(del.indexOf('canDeleteCoupon(coupon)') < del.indexOf('deleteCoupon(code)'), 'use count is checked before deleting');
  assert.match(del, /COUPON_IN_USE_REASON \}, \{ status: 409 \}/);
  assert.match(del, /couponDeleteRefusal\(/);
});

test('the page shows Delete only for an unused code and asks first', () => {
  const src = read('../../components/AdminCouponManager.js');
  assert.match(src, /canDeleteCoupon\(c\) \?/);
  assert.match(src, /window\.confirm\(deleteConfirmText\(coupon\)\)/);
  assert.match(src, /method: 'DELETE'/);
  assert.match(src, /disabled aria-describedby=/);
  assert.match(src, /\{COUPON_IN_USE_REASON\}/);
});
