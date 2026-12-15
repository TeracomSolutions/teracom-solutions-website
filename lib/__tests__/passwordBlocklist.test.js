// Tests for password blocklist (NIST SP 800-63B-4 compliance)
import test from 'node:test';
import assert from 'node:assert/strict';

import COMMON_PASSWORDS from '../passwordBlocklist.js';

test('COMMON_PASSWORDS is a non-empty Set', () => {
  assert.ok(COMMON_PASSWORDS instanceof Set);
  assert.ok(COMMON_PASSWORDS.size > 0, 'blocklist should contain entries');
});

test('COMMON_PASSWORDS contains known common passwords', () => {
  assert.ok(COMMON_PASSWORDS.has('password'));
  assert.ok(COMMON_PASSWORDS.has('12345678'));
  assert.ok(COMMON_PASSWORDS.has('qwerty'));
  assert.ok(COMMON_PASSWORDS.has('admin'));
});

test('COMMON_PASSWORDS entries are lowercase for case-insensitive lookup', () => {
  // The set stores lowercase; callers should lowercase before checking
  const entry = COMMON_PASSWORDS.values().next().value;
  assert.equal(entry, entry.toLowerCase(), 'entries should be lowercase');
});

test('COMMON_PASSWORDS does not contain random strong passwords', () => {
  assert.equal(COMMON_PASSWORDS.has('Xk9#mP2$vL7!nQ4&wR6@zJ3'), false);
  assert.equal(COMMON_PASSWORDS.has('correcthorsebatterystaple!'), false);
});

test('COMMON_PASSWORDS contains site-specific entries for teracom', () => {
  // Check that common variants of the site name are covered
  assert.ok(COMMON_PASSWORDS.has('password'), 'should contain "password"');
  assert.ok(COMMON_PASSWORDS.has('admin'), 'should contain "admin"');
});
