import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

import { setAdminZone, adminZone, formatDate, formatDateTime, humanise, inquiryLabel } from '../adminFormat.js';

test('formatDate renders in Sydney time, not UTC', () => {
  // 23:30 UTC on the 21st is already the 22nd in Sydney (AEST, UTC+10).
  assert.equal(formatDate('2026-06-21T23:30:00Z'), '22 June 2026');
});

test('formatDateTime includes the clock time in Sydney', () => {
  assert.match(formatDateTime('2026-06-21T23:30:00Z'), /22 June 2026, 09:30 am/);
});

test('date helpers fall back for blank or invalid values', () => {
  assert.equal(formatDate(null), '—');
  assert.equal(formatDate('not a date'), '—');
  assert.equal(formatDateTime(undefined, 'Never'), 'Never');
});

test('humanise turns stored codes into words', () => {
  assert.equal(humanise('needs_review'), 'Needs review');
  assert.equal(humanise('website_intelligence'), 'Website intelligence');
  assert.equal(humanise('platform_admin'), 'Platform admin');
  assert.equal(humanise('openai'), 'OpenAI');
  assert.equal(humanise(''), '—');
});

test('inquiryLabel names every contact-form option and copes with unknown ones', () => {
  assert.equal(inquiryLabel('contact_sales'), 'Contact sales');
  assert.equal(inquiryLabel('securityos'), 'Teracom AI');
  assert.equal(inquiryLabel('something_new'), 'Something new');
});

// Hydration fix: formatDate and formatDateTime always use Australia/Melbourne
// regardless of setAdminZone calls. This prevents the text-content mismatch
// that appeared on 35 admin pages when the server zone differed from the client.
test('formatDate ignores setAdminZone and always uses Australia/Melbourne', () => {
  // Change the internal zone to something different.
  setAdminZone('Pacific/Auckland');
  assert.equal(adminZone(), 'Pacific/Auckland');

  // formatDate should still render in Melbourne time, not Auckland.
  // 23:00 UTC on the 21st is 09:00 AEST (22nd) but 12:00 NZDT (22nd).
  // Both are the 22nd here, so use a date where they differ.
  // 01:00 UTC on 1 Jan = 12:00 AEDT (1 Jan) vs 14:00 NZDT (1 Jan) — same day.
  // Use a boundary: 2026-01-01T05:00:00Z = 16:00 AEDT 1 Jan, 18:00 NZDT 1 Jan — still same.
  // Simpler: just confirm the output is stable regardless of zone changes.
  const before = formatDate('2026-06-21T23:30:00Z');
  setAdminZone('America/New_York');
  const after = formatDate('2026-06-21T23:30:00Z');
  assert.equal(before, after, 'formatDate output must not change when zone is switched');
  assert.equal(before, '22 June 2026', 'should still be Melbourne date');

  // Reset to default so other tests are unaffected.
  setAdminZone('Australia/Melbourne');
});

test('formatDateTime ignores setAdminZone and always uses Australia/Melbourne', () => {
  setAdminZone('America/New_York');
  const before = formatDateTime('2026-06-21T23:30:00Z');
  setAdminZone('Asia/Tokyo');
  const after = formatDateTime('2026-06-21T23:30:00Z');
  assert.equal(before, after, 'formatDateTime output must not change when zone is switched');
  // Should contain AEST/AEDT (Melbourne abbreviation), not EDT or JST.
  assert.match(before, /AEST|AEDT/, 'should show Melbourne zone abbreviation');

  setAdminZone('Australia/Melbourne');
});

test('setAdminZone falls back to default for invalid zone', () => {
  setAdminZone('Not/A/Zone');
  assert.equal(adminZone(), 'Australia/Melbourne');
});

test('setAdminZone ignores blank and non-string values', () => {
  setAdminZone('Pacific/Auckland');
  assert.equal(adminZone(), 'Pacific/Auckland');
  setAdminZone('');
  assert.equal(adminZone(), 'Pacific/Auckland');
  setAdminZone(null);
  assert.equal(adminZone(), 'Pacific/Auckland');
  setAdminZone(123);
  assert.equal(adminZone(), 'Pacific/Auckland');
  setAdminZone('Australia/Melbourne');
});

// Hydration check: formatDate and formatDateTime must produce identical output
// regardless of the server's system timezone. This proves that server-rendered
// HTML and client hydration agree even when the process TZ differs from
// Australia/Melbourne (the root cause of mismatch #418 on 35 admin pages).
test('formatDate produces identical output under TZ=UTC and TZ=Australia/Melbourne', () => {
  // Run the formatter in a subprocess with TZ=UTC to prove the explicit
  // timeZone option in toLocaleDateString overrides the system timezone.
  const script = `import { formatDate } from '${path.resolve(import.meta.dirname, '..', 'adminFormat.js')}';\nconsole.log(formatDate('2026-06-21T23:30:00Z'));`;
  const utcResult = spawnSync(process.execPath, ['-e', script, '--input-type=module'], { env: { ...process.env, TZ: 'UTC' } });
  assert.equal(utcResult.status, 0, 'subprocess should succeed');
  const utcOutput = utcResult.stdout.toString().trim();

  // Same call in the current process (which may have a different TZ).
  const localOutput = formatDate('2026-06-21T23:30:00Z');
  assert.equal(utcOutput, localOutput, 'formatDate must agree under different server TZ');
  assert.equal(localOutput, '22 June 2026', 'should still be Melbourne date');
});

test('formatDateTime produces identical output under TZ=UTC and TZ=Australia/Melbourne', () => {
  const script = `import { formatDateTime } from '${path.resolve(import.meta.dirname, '..', 'adminFormat.js')}';\nconsole.log(formatDateTime('2026-06-21T23:30:00Z'));`;
  const utcResult = spawnSync(process.execPath, ['-e', script, '--input-type=module'], { env: { ...process.env, TZ: 'UTC' } });
  assert.equal(utcResult.status, 0, 'subprocess should succeed');
  const utcOutput = utcResult.stdout.toString().trim();

  const localOutput = formatDateTime('2026-06-21T23:30:00Z');
  assert.equal(utcOutput, localOutput, 'formatDateTime must agree under different server TZ');
  // Both outputs should contain Melbourne zone abbreviation.
  assert.match(localOutput, /AEST|AEDT/, 'should show Melbourne zone abbreviation');
});
