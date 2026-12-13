import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  CAPABILITY_LABELS, capabilityRows, connectNotice, expiryText, expiryTone, orderFlowNote, visibleConnections,
} from '../accountingPlatforms.js';

test('only the chosen accounting platform card shows', () => {
  const list = [{ key: 'zoho_books' }, { key: 'xero' }, { key: 'myob' }, { key: 'quickbooks' }, { key: 'coolify' }];
  assert.deepEqual(visibleConnections(list, 'xero').map((c) => c.key), ['xero', 'coolify']);
  assert.deepEqual(visibleConnections(list, '').map((c) => c.key), ['coolify']);
});

test('a sign-in result becomes a notice', () => {
  assert.deepEqual(connectNotice({ quickbooks: 'connected' }), { ok: true, text: 'QuickBooks Online is connected.' });
  assert.equal(connectNotice({ myob: 'failed', reason: 'No.' }).text, 'MYOB Business did not connect. No.');
  assert.equal(connectNotice({}), null);
});

test('advertising sign-ins come back with a notice too', () => {
  assert.deepEqual(connectNotice({ ad_google_ads: 'connected' }), { ok: true, text: 'Google Ads is connected.' });
  assert.equal(connectNotice({ ad_tiktok: 'failed', reason: 'No.' }).text, 'TikTok did not connect. No.');
});

test('every capability the backend reports gets a row, in order, with its label', () => {
  const rows = capabilityRows({
    contact: true, item: true, invoice: true, payment: true,
    credit_note: true, refund: false, purchase_order: true, delivery_note: false,
  });
  assert.deepEqual(rows, [
    { key: 'contact', label: 'Contacts', ok: true },
    { key: 'item', label: 'Items', ok: true },
    { key: 'invoice', label: 'Invoices', ok: true },
    { key: 'payment', label: 'Payments', ok: true },
    { key: 'credit_note', label: 'Credit notes', ok: true },
    { key: 'refund', label: 'Refunds', ok: false },
    { key: 'purchase_order', label: 'Purchase orders', ok: true },
    { key: 'delivery_note', label: 'Delivery notes', ok: false },
  ]);
});

test('a missing or odd capability is never shown as available', () => {
  const rows = capabilityRows({ contact: 'yes', invoice: 1 });
  assert.equal(rows.length, 8);
  assert.ok(rows.every((row) => row.ok === false));
  assert.equal(capabilityRows(null).length, 8);
  assert.equal(capabilityRows(undefined).every((row) => !row.ok), true);
});

test('the capability keys match the backend adapter operations', () => {
  // services/accounting/interface.py OPERATIONS on the website backend.
  assert.deepEqual(Object.keys(CAPABILITY_LABELS),
    ['contact', 'item', 'invoice', 'payment', 'credit_note', 'refund', 'purchase_order', 'delivery_note']);
});

test('the sign-in expiry reads as a plain Australian date', () => {
  const now = new Date('2026-12-13T00:00:00Z');
  assert.equal(expiryText('2027-02-03T00:00:00Z', now), 'Sign-in renews automatically; reconnect before 3 Feb 2027');
  assert.equal(expiryTone('2027-02-03T00:00:00Z', now), '');
});

test('the date is the Melbourne date, not the UTC one', () => {
  // 3 Feb 2027 at 14:00 UTC is already 4 Feb in Melbourne.
  const now = new Date('2026-12-13T00:00:00Z');
  assert.equal(expiryText('2027-02-03T14:00:00Z', now), 'Sign-in renews automatically; reconnect before 4 Feb 2027');
});

test('September is Sep, whatever the ICU version says', () => {
  const now = new Date('2027-01-01T00:00:00Z');
  assert.equal(expiryText('2027-09-10T00:00:00Z', now), 'Sign-in renews automatically; reconnect before 10 Sep 2027');
});

test('amber inside 14 days, red once it has passed', () => {
  const now = new Date('2027-01-25T00:00:00Z');
  assert.equal(expiryTone('2027-02-03T00:00:00Z', now), 'warn');
  assert.equal(expiryTone('2027-02-08T00:00:01Z', now), '');
  assert.equal(expiryTone('2027-02-07T23:59:59Z', now), 'warn');

  const later = new Date('2027-02-04T00:00:00Z');
  assert.equal(expiryTone('2027-02-03T00:00:00Z', later), 'bad');
  assert.equal(expiryText('2027-02-03T00:00:00Z', later), 'Sign-in expired on 3 Feb 2027; press Connect to sign in again');
});

test('no expiry, or one that is not a date, shows nothing', () => {
  assert.equal(expiryText(null), '');
  assert.equal(expiryText(''), '');
  assert.equal(expiryText('not a date'), '');
  assert.equal(expiryTone(null), '');
  assert.equal(expiryTone('not a date'), '');
});

test('the order-flow note only shows while sending orders is not built', () => {
  assert.equal(orderFlowNote(false, 'Xero'),
    'Sending orders to Xero is being built; orders are still recorded in Sales > Orders and emailed to sales.');
  assert.equal(orderFlowNote(true, 'Xero'), '');
  assert.equal(orderFlowNote(undefined, 'Xero'), '');
});

test('the proxy route forwards the staff session to the backend accounting summary', () => {
  const route = readFileSync(new URL('../../app/api/admin/connections/accounting/route.js', import.meta.url), 'utf8');
  assert.match(route, /withAdminSession/);
  assert.match(route, /fetchAccountingSummary/);
  const api = readFileSync(new URL('../api/adminConnections.js', import.meta.url), 'utf8');
  assert.match(api, /'\/staff\/connections\/accounting'/);
});

test('the Connections page no longer says the order flow is not built for every other package', () => {
  const page = readFileSync(new URL('../../app/admin/connections/page.js', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /is not built yet; today the order flow works with Zoho Books/);
  assert.match(page, /capabilityRows/);
  assert.match(page, /expiryText/);
  assert.match(page, /Not available in/);
  assert.match(page, /an alarm before the sign-in expires/);
});
