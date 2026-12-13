import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const source = read('components/AdminCouponManager.js');

// The component is JSX, which node --test cannot import, so the rule is taken
// from the file itself and run as it is written there.
function loadCouponIsActive() {
  const start = source.indexOf('function couponIsActive(');
  assert.ok(start >= 0, 'couponIsActive is in the component');
  const end = source.indexOf('\n}\n', start);
  return new Function(`${source.slice(start, end + 2)}\nreturn couponIsActive;`)();
}

const couponIsActive = loadCouponIsActive();
const NOW = Date.parse('2026-12-12T03:00:00Z');
const on = { active: true, expires_at: null, max_redemptions: null, redemptions: 0 };

test('a switched-on code with no expiry and no limit is active', () => {
  assert.equal(couponIsActive(on, NOW), true);
  assert.equal(couponIsActive({ ...on, redemptions: 500 }, NOW), true);
});

test('a switched-off code is not active', () => {
  assert.equal(couponIsActive({ ...on, active: false }, NOW), false);
});

test('a code past its expiry is not active; one still to expire is', () => {
  assert.equal(couponIsActive({ ...on, expires_at: '2026-12-11T12:59:59Z' }, NOW), false);
  assert.equal(couponIsActive({ ...on, expires_at: '2026-12-31T12:59:59Z' }, NOW), true);
});

test('a code is used up only when uses reach its limit', () => {
  assert.equal(couponIsActive({ ...on, max_redemptions: 1, redemptions: 1 }, NOW), false);
  assert.equal(couponIsActive({ ...on, max_redemptions: 50, redemptions: 51 }, NOW), false);
  assert.equal(couponIsActive({ ...on, max_redemptions: 50, redemptions: 49 }, NOW), true);
});

test('the tick box sits above Existing codes, ticked by default', () => {
  const box = source.indexOf('Show only active coupons');
  assert.ok(box >= 0);
  assert.ok(box < source.indexOf('Existing codes'));
  assert.match(source, /useState\(true\);/);
  assert.match(source, /checked=\{onlyActive\}/);
});

test('the list shows only active codes when ticked and every code when not', () => {
  assert.match(source, /onlyActive \? coupons\.filter\(\(c\) => couponIsActive\(c\)\) : coupons/);
  assert.match(source, /shown\.map\(/);
  assert.doesNotMatch(source, /coupons\.map\(/);
});

test('it says how many are hidden', () => {
  assert.match(source, /\{hiddenCount\} not active, hidden/);
  assert.match(source, /onlyActive && hiddenCount > 0/);
});

test('the choice is remembered in the browser, and storage errors are caught', () => {
  const readFn = source.slice(source.indexOf('function readOnlyActive'), source.indexOf('function saveOnlyActive'));
  const saveFn = source.slice(source.indexOf('function saveOnlyActive'), source.indexOf('export default'));
  assert.match(readFn, /try \{[\s\S]*localStorage\.getItem\(ONLY_ACTIVE_KEY\)[\s\S]*\} catch \{[\s\S]*return true;/);
  assert.match(saveFn, /try \{[\s\S]*localStorage\.setItem\(ONLY_ACTIVE_KEY[\s\S]*\} catch \{/);
});
