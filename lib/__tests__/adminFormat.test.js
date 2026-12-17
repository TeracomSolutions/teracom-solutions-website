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

// Hydration check: server-rendered HTML must not depend on the server's own time zone (the cause of mismatch #418 on 35
// admin pages). Each side runs in its own process with its own explicit TZ; nothing is compared against this process's
// zone, which CI may set to anything.
const FORMAT_MODULE = path.resolve(import.meta.dirname, '..', 'adminFormat.js');

function inZone(zone, script) {
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', script], { env: { ...process.env, TZ: zone } });
  assert.equal(run.status, 0, `subprocess under TZ=${zone} should succeed: ${run.stderr.toString().slice(0, 300)}`);
  return run.stdout.toString().trim();
}

const ZONES = ['UTC', 'Australia/Melbourne'];
// Instants either side of midnight in Melbourne and of the daylight-saving changes, where a zone mix-up shows.
const INSTANTS = ['2026-06-21T23:30:00Z', '2026-12-31T13:30:00Z', '2026-04-04T15:59:00Z', '2026-10-03T15:59:00Z'];

test('formatDate is the same text under TZ=UTC and TZ=Australia/Melbourne (each run in its own process)', () => {
  const script = `import { formatDate } from ${JSON.stringify(FORMAT_MODULE)};\nconsole.log(JSON.stringify(${JSON.stringify(INSTANTS)}.map((i) => formatDate(i))));`;
  const [utc, melbourne] = ZONES.map((zone) => inZone(zone, script));
  assert.equal(utc, melbourne);
  assert.equal(JSON.parse(utc)[0], '22 June 2026', 'and it is the Melbourne date');
});

test('formatDateTime is the same text under TZ=UTC and TZ=Australia/Melbourne (each run in its own process)', () => {
  const script = `import { formatDateTime } from ${JSON.stringify(FORMAT_MODULE)};\nconsole.log(JSON.stringify(${JSON.stringify(INSTANTS)}.map((i) => formatDateTime(i))));`;
  const [utc, melbourne] = ZONES.map((zone) => inZone(zone, script));
  assert.equal(utc, melbourne);
  assert.match(JSON.parse(utc)[0], /22 June 2026, 09:30 am/);
});

test('React server markup that shows these dates is identical under TZ=UTC and TZ=Australia/Melbourne', () => {
  // The admin pages (JSX) cannot be imported by `node --test`, so this renders the same kind of tree they draw: rows
  // and headings whose text is formatDate / formatDateTime output, through react-dom/server as Next does on the server.
  const script = [
    `import { createElement as h } from 'react';`,
    `import { renderToString } from 'react-dom/server';`,
    `import { formatDate, formatDateTime } from ${JSON.stringify(FORMAT_MODULE)};`,
    `const rows = ${JSON.stringify(INSTANTS)}.map((at) => h('tr', { key: at }, h('td', null, formatDate(at)), h('td', null, formatDateTime(at))));`,
    `console.log(renderToString(h('table', null, h('tbody', null, rows))));`,
  ].join('\n');
  const [utc, melbourne] = ZONES.map((zone) => inZone(zone, script));
  assert.ok(utc.includes('<td>22 June 2026</td>'), 'the markup carries the dates');
  assert.equal(utc, melbourne, 'server HTML must not depend on the server time zone');
});
