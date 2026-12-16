import test from 'node:test';
import assert from 'node:assert/strict';

import { levelLabel, presetFor, applyPreset, summarisePermissions, areaVisible } from '../permissionsView.js';

const SECTIONS = [{ key: 'orders', label: 'Orders' }, { key: 'sales', label: 'Sales' }, { key: 'store', label: 'Store' }];
const PRESETS = [{ key: 'viewer', permissions: { orders: 'read', sales: 'read', store: 'read' } }, { key: 'none', permissions: { orders: 'none', sales: 'none', store: 'none' } }];

test('levelLabel', () => {
  assert.equal(levelLabel('none'), 'No access');
  assert.equal(levelLabel('read'), 'Read only');
  assert.equal(levelLabel('write'), 'Read and write');
  assert.equal(levelLabel('x'), 'x');
});

test('presetFor matches, missing as none, custom, no presets', () => {
  assert.equal(presetFor({ orders: 'read', sales: 'read', store: 'read' }, PRESETS), 'viewer');
  assert.equal(presetFor({}, PRESETS), 'none');
  assert.equal(presetFor({ orders: 'write' }, PRESETS), 'custom');
  assert.equal(presetFor({}, undefined), 'custom');
});

test('applyPreset returns a copy or empty object', () => {
  const copy = applyPreset(PRESETS[0]);
  assert.deepEqual(copy, PRESETS[0].permissions);
  assert.notEqual(copy, PRESETS[0].permissions);
  assert.deepEqual(applyPreset(undefined), {});
});

test('summarisePermissions mixed levels', () => {
  const result = summarisePermissions({ orders: 'write', sales: 'read', store: 'read' }, SECTIONS);
  assert.deepEqual(result, ['Read and write: Orders', 'Read only: Sales, Store']);
});

test('summarisePermissions single and empty', () => {
  assert.deepEqual(summarisePermissions({ sales: 'read' }, SECTIONS), ['Read only: Sales']);
  assert.deepEqual(summarisePermissions({}, SECTIONS), ['No access to anything yet.']);
});

test('areaVisible administrator when permissions missing', () => {
  assert.equal(areaVisible('/admin/orders', undefined), true);
  assert.equal(areaVisible('/admin/sales', null), true);
});

test('areaVisible sales, none, suppliers', () => {
  assert.equal(areaVisible('/admin/sales', { orders: 'read' }), true);
  assert.equal(areaVisible('/admin/sales', { sales: 'none', orders: 'none', purchase_orders: 'none' }), false);
  assert.equal(areaVisible('/admin/suppliers', { store: 'write' }), true);
  assert.equal(areaVisible('/admin/suppliers', {}), false);
});

test('areaVisible unmapped areas remain visible', () => {
  assert.equal(areaVisible('/admin/something-new', {}), true);
  assert.equal(areaVisible('/admin/unknown-page', { orders: 'read' }), true);
});

test('areaVisible activity visible with audit_log', () => {
  assert.equal(areaVisible('/admin/activity', { audit_log: 'read' }), true);
});

test('areaVisible hides admin-only pages from operators', () => {
  // Operator with no 'admin_only' permission cannot see Dashboard.
  assert.equal(areaVisible('/admin/dashboard', { orders: 'read', forms: 'read' }), false);
  // Operator with explicit permissions but no admin_only cannot see admin pages.
  assert.equal(areaVisible('/admin/files', { sales: 'write', store: 'read' }), false);
  assert.equal(areaVisible('/admin/backups', {}), false);
  assert.equal(areaVisible('/admin/about', { audit_log: 'none' }), false);
  // Administrator (no permissions object) can still see everything.
  assert.equal(areaVisible('/admin/dashboard', undefined), true);
  assert.equal(areaVisible('/admin/files', null), true);
});

test('areaVisible activity visible with audit_log or admin_only', () => {
  assert.equal(areaVisible('/admin/activity', { audit_log: 'read' }), true);
  assert.equal(areaVisible('/admin/activity', { admin_only: true }), true);
  assert.equal(areaVisible('/admin/activity', { audit_log: 'none', admin_only: 'none' }), false);
});

test('areaVisible account page visible to operators', () => {
  // /admin/account is the user's own account settings (password, two-factor).
  // It is not in the admin_only mapping so operators can reach it.
  assert.equal(areaVisible('/admin/account', { orders: 'read' }), true);
  assert.equal(areaVisible('/admin/account', {}), true);
});
