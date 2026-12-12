import test from 'node:test';
import assert from 'node:assert/strict';

import { deploymentCard, runningCommit } from '../deployInfo.js';

test('the running commit comes from Coolify or the build, never Vercel', () => {
  assert.equal(runningCommit({ SOURCE_COMMIT: '7a4bed4d0ea562ed0d24f0a6d45214fc04e0b53a' }), '7a4bed4d0ea562ed0d24f0a6d45214fc04e0b53a');
  assert.equal(runningCommit({ BUILD_COMMIT: 'abcdef1234' }), 'abcdef1234');
  assert.equal(runningCommit({ SOURCE_COMMIT: 'abcdef1', BUILD_COMMIT: '1234567' }), 'abcdef1');
  assert.equal(runningCommit({ VERCEL_GIT_COMMIT_SHA: 'abcdef1234' }), '');
  assert.equal(runningCommit({ SOURCE_COMMIT: 'HEAD' }), '');
});

test('the deployment card names Coolify and the commit, or says how to show it', () => {
  assert.deepEqual(deploymentCard({ SOURCE_COMMIT: '7a4bed4d0ea5' }), { status: 'connected', detail: 'Coolify, commit 7a4bed4.' });
  const unknown = deploymentCard({});
  assert.equal(unknown.status, 'attention');
  assert.match(unknown.detail, /Source commit availability/);
  assert.doesNotMatch(unknown.detail, /Vercel/);
});

test('Stripe and Turnstile show once, as the website card with the backend Edit fields', async () => {
  const { joinWebsiteConnections } = await import('../storedConnectionResults.js');
  const backend = [
    { key: 'cloudflare', editable: true, fields: [] },
    { key: 'stripe', status: 'not_set_up', editable: true, fields: [{ name: 'secret_key', secret: true, set: true, hint: '…abcd' }] },
  ];
  const website = [
    { key: 'stripe', status: 'unknown', detail: 'Live key ending abcd.', editable: false, fields: [], can_test: true },
    { key: 'turnstile', status: 'not_set_up', editable: false, fields: [] },
    { key: 'deployment', status: 'connected', editable: false, fields: [] },
  ];
  const joined = joinWebsiteConnections(backend, website);
  assert.deepEqual(joined.map((c) => c.key), ['cloudflare', 'stripe', 'turnstile', 'deployment']);
  const stripe = joined.find((c) => c.key === 'stripe');
  assert.equal(stripe.status, 'unknown');
  assert.equal(stripe.editable, true);
  assert.equal(stripe.fields[0].hint, '…abcd');
  assert.equal(joined.find((c) => c.key === 'turnstile').editable, false);
  assert.equal(stripe.manage_href, undefined);
});
