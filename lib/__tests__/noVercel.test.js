import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

// The website moved from Vercel to Coolify on 12 December 2026. The connection cards, the status
// feed and the deployment card must not point at Vercel or read its variables any more.
const FILES = [
  'lib/websiteConnections.js', 'components/AdminConnections.js', 'components/AdminConnectionForm.js',
  'app/api/status/route.js', 'app/api/track/route.js', 'next.config.mjs', 'components/AdminPlatformRules.js',
  'app/admin/connections/page.js', 'lib/adminGuide/connections.js',
];

test('no Vercel links, buttons or variables are left in the connection and deployment code', () => {
  for (const file of FILES) {
    const source = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /vercel/i, file);
  }
  assert.equal(fs.existsSync('vercel.json'), false);
});

test('Stripe and Turnstile cards are edited on the card and say their keys are in Coolify', () => {
  const source = fs.readFileSync('lib/websiteConnections.js', 'utf8');
  assert.ok(source.includes("Coolify application"));
  assert.ok(source.includes('deploymentCard()'));
  const steps = fs.readFileSync('lib/connectionInstructions.js', 'utf8');
  for (const key of ['coolify:', 'stripe:', 'turnstile:']) assert.ok(steps.includes(key), key);
  assert.doesNotMatch(steps, /vercel/i);
  const form = fs.readFileSync('components/AdminConnectionForm.js', 'utf8');
  assert.ok(form.includes('data.message || done'));
});
