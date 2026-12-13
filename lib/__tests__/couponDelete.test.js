import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { COUPON_IN_USE, couponCanDelete, deleteConfirmText, findCoupon } from '../couponEdit.js';
import { decideCouponDelete } from '../couponDelete.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const unused = { id: 1, code: 'SPECIAL100', redemptions: 0 };
const used = { id: 2, code: 'SPRING25', redemptions: 3 };

function service({ coupons = [unused, used], listFails = false, deleteError = null } = {}) {
  const deleted = [];
  return {
    deleted,
    listCoupons: async () => {
      if (listFails) throw Object.assign(new Error('down'), { status: 0 });
      return { coupons };
    },
    deleteCoupon: async (code) => {
      if (deleteError) throw deleteError;
      deleted.push(code);
      return null;
    },
  };
}

test('only a code used 0 times can be deleted', () => {
  assert.equal(couponCanDelete(unused), true);
  assert.equal(couponCanDelete({ code: 'NEW' }), true);
  assert.equal(couponCanDelete(used), false);
  assert.equal(couponCanDelete({ code: 'ONE', redemptions: 1 }), false);
  assert.equal(couponCanDelete(null), false);
});

test('the confirmation names the code and says it cannot be undone', () => {
  assert.equal(deleteConfirmText(unused), 'Delete SPECIAL100? This cannot be undone.');
  assert.equal(COUPON_IN_USE, 'Used on orders: switch it off instead');
});

test('a code is found whatever its case', () => {
  assert.equal(findCoupon([unused, used], 'special100'), unused);
  assert.equal(findCoupon([unused], 'NOPE'), null);
  assert.equal(findCoupon(undefined, 'X'), null);
});

test('an unused code is deleted', async () => {
  const s = service();
  const result = await decideCouponDelete('special100', s);
  assert.deepEqual(result, { status: 200, body: { deleted: 'SPECIAL100' } });
  assert.deepEqual(s.deleted, ['SPECIAL100']);
});

test('a used code is refused with 409 and never reaches the coupon service delete', async () => {
  const s = service();
  const result = await decideCouponDelete('SPRING25', s);
  assert.deepEqual(result, { status: 409, body: { error: COUPON_IN_USE } });
  assert.deepEqual(s.deleted, []);
});

test('the coupon service refusing a used code is passed on as the same 409', async () => {
  const s = service({ deleteError: Object.assign(new Error('used'), { status: 409 }) });
  assert.deepEqual(await decideCouponDelete('SPECIAL100', s), { status: 409, body: { error: COUPON_IN_USE } });
});

test('an unknown code is 404 and a blank one is 400', async () => {
  const s = service();
  assert.deepEqual(await decideCouponDelete('NOPE', s), { status: 404, body: { error: 'No such code.' } });
  assert.equal((await decideCouponDelete('', s)).status, 400);
  assert.equal((await decideCouponDelete(null, s)).status, 400);
  assert.equal((await decideCouponDelete('X'.repeat(41), s)).status, 400);
  assert.deepEqual(s.deleted, []);
});

test('a coupon service with no delete route yet says so plainly', async () => {
  const s = service({ deleteError: Object.assign(new Error('Method Not Allowed'), { status: 405 }) });
  const result = await decideCouponDelete('SPECIAL100', s);
  assert.equal(result.status, 502);
  assert.match(result.body.error, /cannot delete codes yet/);
});

test('an unreachable coupon service is 502 and nothing is deleted', async () => {
  const s = service({ listFails: true });
  assert.deepEqual(await decideCouponDelete('SPECIAL100', s), { status: 502, body: { error: 'Could not reach the coupon service.' } });
  assert.deepEqual(s.deleted, []);
});

test('the route deletes only with Coupons write access, through the shared rule', () => {
  const route = read('app/api/admin/coupons/route.js');
  const del = route.slice(route.indexOf('export async function DELETE'));
  assert.match(del, /couponAccess\('write'\)/);
  assert.match(del, /decideCouponDelete\(code, \{ listCoupons, deleteCoupon \}\)/);
});

test('the table offers Delete only for unused codes, and shows the reason on used ones', () => {
  const source = read('components/AdminCouponManager.js');
  assert.match(source, /couponCanDelete\(c\) \?/);
  assert.match(source, /window\.confirm\(deleteConfirmText\(coupon\)\)/);
  assert.match(source, /disabled\s+title=\{COUPON_IN_USE\}/);
  // The reason's id comes from the code, which every coupon has, so ids never clash.
  assert.match(source, /aria-describedby=\{`coupon-keep-\$\{c\.code\}`\}/);
  assert.match(source, /method: 'DELETE'/);
});
