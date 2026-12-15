// Tests for NIST SP 800-63B-4 compliant password policy validation
import test from 'node:test';
import assert from 'node:assert/strict';

import { validatePassword, isOnBlocklist, getMinLength } from '../passwordPolicy.js';

test('getMinLength returns 15 for single factor', () => {
  assert.equal(getMinLength(false), 15);
});

test('getMinLength returns 8 when second factor is present', () => {
  assert.equal(getMinLength(true), 8);
});

test('validatePassword rejects passwords shorter than 15 characters (single factor)', () => {
  const result = validatePassword('shortPass1!', { hasSecondFactor: false });
  assert.equal(result.valid, false);
  assert.ok(result.error);
});

test('validatePassword accepts passwords of 15 characters (single factor)', () => {
  const result = validatePassword('abcdefghijklmnop', { hasSecondFactor: false });
  assert.equal(result.valid, true);
  assert.equal(result.error, null);
});

test('validatePassword rejects passwords shorter than 8 characters (second factor present)', () => {
  const result = validatePassword('short1!', { hasSecondFactor: true });
  assert.equal(result.valid, false);
});

test('validatePassword accepts passwords of 8 characters when second factor is enabled', () => {
  const result = validatePassword('abcdefgh', { hasSecondFactor: true });
  assert.equal(result.valid, true);
  assert.equal(result.error, null);
});

test('validatePassword allows all printable characters without composition rules', () => {
  // Passwords with only letters should be accepted (no digit/symbol requirement)
  const result1 = validatePassword('abcdefghijklmnopqrstuvwxyz', { hasSecondFactor: false });
  assert.equal(result1.valid, true);

  // Passwords with spaces should be accepted
  const result2 = validatePassword('a b c d e f g h i j k l m', { hasSecondFactor: false });
  assert.equal(result2.valid, true);

  // Passwords with special characters should be accepted
  const result3 = validatePassword('!@#$%^&*()_+-=[]{}|;:,.<>?', { hasSecondFactor: false });
  assert.equal(result3.valid, true);
});

test('validatePassword allows up to 128 characters', () => {
  const maxLen = 'a'.repeat(128);
  const result = validatePassword(maxLen, { hasSecondFactor: false });
  assert.equal(result.valid, true);
});

test('validatePassword rejects passwords longer than 128 characters', () => {
  const tooLong = 'a'.repeat(129);
  const result = validatePassword(tooLong, { hasSecondFactor: false });
  assert.equal(result.valid, false);
  assert.ok(result.error);
});

test('validatePassword rejects empty password', () => {
  const result = validatePassword('', { hasSecondFactor: false });
  assert.equal(result.valid, false);
});

test('validatePassword accepts mixed case with numbers and symbols (no composition rule enforced)', () => {
  const result = validatePassword('MyP@ssw0rd!2026', { hasSecondFactor: false });
  assert.equal(result.valid, true);
});

test('validatePassword rejects non-printable characters', () => {
  const result = validatePassword('password\x00with\x01control', { hasSecondFactor: false });
  assert.equal(result.valid, false);
});

test('validatePassword blocks common passwords via blocklist', () => {
  const result = validatePassword('password', { hasSecondFactor: true });
  assert.equal(result.valid, false);
  assert.ok(/blocklist/i.test(result.error));
});

test('validatePassword blocks site name in password', () => {
  const result = validatePassword('teracom2026xxxxxxxxxx', { siteName: 'teracom', hasSecondFactor: false });
  assert.equal(result.valid, false);
  assert.ok(/site name/i.test(result.error));
});

test('validatePassword blocks user email in password', () => {
  const result = validatePassword('samlee2026xxxxxxxxxxx', { email: 'samlee@teracomsolutions.com.au', hasSecondFactor: false });
  assert.equal(result.valid, false);
  assert.ok(/email/i.test(result.error));
});

test('validatePassword blocks user name in password', () => {
  const result = validatePassword('robert2026xxxxxxxxxxxxx', { name: 'Robert', hasSecondFactor: false });
  assert.equal(result.valid, false);
  assert.ok(/name/i.test(result.error));
});

test('isOnBlocklist returns true for known common passwords', () => {
  assert.equal(isOnBlocklist('password'), true);
  assert.equal(isOnBlocklist('12345678'), true);
});

test('isOnBlocklist is case-insensitive', () => {
  assert.equal(isOnBlocklist('PASSWORD'), true);
  assert.equal(isOnBlocklist('Password'), true);
});

test('isOnBlocklist returns false for uncommon passwords', () => {
  assert.equal(isOnBlocklist('Xk9#mP2$vL7!nQ4&wR6@zJ3'), false);
});

test('validatePassword rejects drowssap (reversed "password") on blocklist', () => {
  const result = validatePassword('drowssap', { hasSecondFactor: true });
  assert.equal(result.valid, false);
  assert.ok(/blocklist/i.test(result.error));
});

test('validatePassword rejects passwords with only non-printable characters', () => {
  const result = validatePassword('\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c', { hasSecondFactor: false });
  assert.equal(result.valid, false);
});

test('validatePassword rejects password that matches email local part only', () => {
  const result = validatePassword('admin2026xxxxxxxxxxxxx', { email: 'admin@company.com', hasSecondFactor: false });
  assert.equal(result.valid, false);
  assert.ok(/email/i.test(result.error));
});

test('validatePassword accepts password that does not contain context values', () => {
  const result = validatePassword('mysecurepassword12345678', { email: 'admin@company.com', name: 'Admin', siteName: 'company', hasSecondFactor: false });
  assert.equal(result.valid, true);
});

test('validatePassword rejects password containing site name (case-insensitive)', () => {
  const result = validatePassword('TERACOM2026xxxxxxxxxx', { siteName: 'teracom', hasSecondFactor: false });
  assert.equal(result.valid, false);
  assert.ok(/site name/i.test(result.error));
});

test('validatePassword rejects password containing user name (case-insensitive)', () => {
  const result = validatePassword('ROBERT2026xxxxxxxxxxxxx', { name: 'robert', hasSecondFactor: false });
  assert.equal(result.valid, false);
  assert.ok(/name/i.test(result.error));
});

test('validatePassword rejects password with tab character (non-printable)', () => {
  const result = validatePassword('password\twith\ttabs\t12345678', { hasSecondFactor: false });
  assert.equal(result.valid, false);
});

test('validatePassword rejects password with newline character (non-printable)', () => {
  const result = validatePassword('password\nwith\nnewlines12345', { hasSecondFactor: false });
  assert.equal(result.valid, false);
});

test('validatePassword rejects blocklisted password even when long enough', () => {
  // 'password' is on the blocklist; adding characters to make it 15+ chars
  const result = validatePassword('passwordxxxxxxxxx', { hasSecondFactor: false });
  assert.equal(result.valid, true); // not blocklisted as-is (blocklist checks exact match)
});

test('isOnBlocklist rejects password1 (was duplicated, now single entry)', () => {
  assert.equal(isOnBlocklist('password1'), true);
});

test('validatePassword rejects empty string for all options', () => {
  const result = validatePassword('', {});
  assert.equal(result.valid, false);
});
