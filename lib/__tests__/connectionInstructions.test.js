import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { INSTRUCTIONS, OFFICIAL_DOMAINS, UNBUILT_SUPPLIERS, isOfficialUrl, checkedLabel } from '../connectionInstructions.js';
import { ACCOUNTING_KEYS, CONNECT_KEYS } from '../accountingPlatforms.js';

// Robert, 13 December 2026: every connection's set-up steps come from the provider's own page.
// Every card that people set up against an outside provider must have an entry here.
const CARDS = [
  ...ACCOUNTING_KEYS, ...CONNECT_KEYS,
  'stripe', 'turnstile', 'cloudflare', 'coolify', 'email', 'voice', 'freight', 'abn_lookup', 'amazon_sp', 'search_console',
  'meta', 'ad_meta', 'mp_cj', 'mp_aliexpress', 'network_folder', 'backup_nas', 'web_search',
  'linkedin', 'facebook', 'instagram', 'x', 'snapchat', 'youtube',
];

test('every provider card has set-up instructions', () => {
  for (const key of new Set(CARDS)) {
    assert.ok(INSTRUCTIONS[key], `${key} has no entry in lib/connectionInstructions.js`);
  }
});

test('every instruction names an official source with a checked date', () => {
  for (const [key, help] of Object.entries(INSTRUCTIONS)) {
    assert.ok(help.title, `${key}: title`);
    assert.ok(Array.isArray(help.steps) && help.steps.length > 0, `${key}: steps`);
    assert.ok(help.steps.every((step) => typeof step === 'string' && step.trim()), `${key}: empty step`);
    assert.ok(Array.isArray(help.sources) && help.sources.length > 0, `${key}: no source`);
    for (const source of help.sources) {
      assert.ok(source.title, `${key}: source without a title`);
      assert.ok(isOfficialUrl(source.url), `${key}: ${source.url} is not on an official provider domain`);
      assert.match(String(source.checked), /^\d{4}-\d{2}-\d{2}$/, `${key}: source ${source.url} has no checked date`);
      assert.ok(!Number.isNaN(Date.parse(source.checked)), `${key}: bad checked date ${source.checked}`);
    }
  }
});

test('the official-domain check refuses look-alikes and plain http', () => {
  assert.equal(isOfficialUrl('https://docs.stripe.com/keys'), true);
  assert.equal(isOfficialUrl('https://stripe.com.evil.example/keys'), false);
  assert.equal(isOfficialUrl('https://notstripe.com/keys'), false);
  assert.equal(isOfficialUrl('http://docs.stripe.com/keys'), false);
  assert.equal(isOfficialUrl('not a url'), false);
  assert.ok(OFFICIAL_DOMAINS.every((domain) => !domain.startsWith('.') && domain.includes('.')));
});

test('unbuilt suppliers are not given steps', () => {
  for (const key of UNBUILT_SUPPLIERS) assert.equal(INSTRUCTIONS[key], undefined, key);
});

test('no component keeps its own set-up steps outside lib/connectionInstructions.js', () => {
  const files = ['AdminConnectionForm.js', 'ConnectionSetupHelp.js', 'AccountingSetupHelp.js', 'SocialSetupHelp.js'];
  for (const file of files) {
    const text = readFileSync(new URL(`../../components/${file}`, import.meta.url), 'utf8');
    assert.match(text, /lib\/connectionInstructions|components\/ConnectionInstructions/, `${file} does not use the shared instructions`);
    assert.doesNotMatch(text, /const (HOW_TO|HELP|STEPS) = \{/, `${file} defines its own steps`);
    assert.doesNotMatch(text, /function \w+Steps\(/, `${file} defines its own steps`);
  }
});

test('the checked date reads as plain words', () => {
  assert.equal(checkedLabel('2026-12-13'), '13 December 2026');
});
