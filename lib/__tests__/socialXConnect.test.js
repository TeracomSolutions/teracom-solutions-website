import test from 'node:test';
import assert from 'node:assert/strict';

import { NETWORKS, X_OLD_KEYS_NOTE, connectOutcome, connectPath, xReturnPath } from '../socialFormat.js';

const x = NETWORKS.find((n) => n.key === 'x');

test('X asks for the OAuth 2.0 client first, then the four old keys', () => {
  assert.deepEqual(x.credentialFields.map(([field]) => field), [
    'client_id', 'client_secret', 'api_key', 'api_secret', 'access_token', 'access_token_secret',
  ]);
  assert.equal(x.credentialFields[0][1], 'OAuth 2.0 Client ID');
  assert.equal(x.credentialFields[1][1], 'OAuth 2.0 Client secret');
  for (const [, label] of x.credentialFields.slice(2)) assert.ok(label.endsWith(X_OLD_KEYS_NOTE), label);
  assert.match(X_OLD_KEYS_NOTE, /31 Mar 2027/);
});

test('X has Connect, and its help names the app type, the callback and the scopes', () => {
  assert.equal(x.connect, true);
  assert.equal(x.connectLabel, 'Connect to X');
  assert.match(x.help, /Developer Console/);
  assert.match(x.help, /Web App/);
  assert.match(x.help, /Callback URI/);
  for (const scope of ['tweet.read', 'tweet.write', 'users.read', 'offline.access', 'media']) assert.ok(x.help.includes(scope), scope);
  assert.match(x.help, /Connect to X/);
});

test('Snapchat keeps its own Connect', () => {
  const snap = NETWORKS.find((n) => n.key === 'snapchat');
  assert.equal(snap.connect, true);
  assert.equal(connectPath(snap, { id: 'abc' }), '/api/admin/social/snapchat/authorize');
});

test('X connects through its account id, or "x" before the account exists', () => {
  assert.equal(connectPath(x, { id: '1f0c-22' }), '/api/admin/social/accounts/1f0c-22/x/connect');
  assert.equal(connectPath(x, undefined), '/api/admin/social/accounts/x/x/connect');
  assert.equal(connectPath(x, { id: 'a/b' }), '/api/admin/social/accounts/a%2Fb/x/connect');
});

test('the return from a sign-in reads as a notice or an error', () => {
  assert.deepEqual(connectOutcome('x', 'X', { x: 'connected' }), { ok: true, text: 'X connected. Posting is ready; press Check any time.' });
  assert.deepEqual(connectOutcome('x', 'X', { x: 'failed', reason: 'bad code' }), { ok: false, text: 'X did not connect: bad code' });
  // The backend's own failure return: ?x_error=<reason>.
  assert.deepEqual(connectOutcome('x', 'X', { x_error: 'The X sign-in was cancelled' }), { ok: false, text: 'X did not connect: The X sign-in was cancelled' });
  assert.deepEqual(connectOutcome('x', 'X', { x: 'failed' }), { ok: false, text: 'X did not connect: no reason given' });
  assert.equal(connectOutcome('x', 'X', {}), null);
  assert.equal(connectOutcome('x', 'X', undefined), null);
  assert.deepEqual(connectOutcome('snapchat', 'Snapchat', { snapchat: 'connected' }).ok, true);
  // URLSearchParams works too.
  assert.equal(connectOutcome('x', 'X', new URLSearchParams('x=connected')).ok, true);
});

test('the backend redirect is turned into a path on this site, never another host', () => {
  assert.equal(xReturnPath('https://www.teracomsolutions.com.au/admin/social?x=connected'), '/admin/social?x=connected');
  assert.equal(xReturnPath('http://localhost:3001/admin/social?x_error=Too+slow'), '/admin/social?x_error=Too+slow');
  assert.equal(xReturnPath('https://evil.example/steal?x=connected&next=//evil'), '/admin/social?x=connected');
  assert.equal(xReturnPath('/admin/social?x=failed&reason=nope'), '/admin/social?x=failed&reason=nope');
  assert.equal(xReturnPath(''), '/admin/social?x_error=X+did+not+send+the+browser+back.');
  assert.equal(xReturnPath(null), '/admin/social?x_error=X+did+not+send+the+browser+back.');
  assert.equal(xReturnPath('https://www.teracomsolutions.com.au/admin/social'), '/admin/social?x_error=X+did+not+send+the+browser+back.');
  const long = xReturnPath(`/admin/social?x_error=${'a'.repeat(500)}`);
  assert.equal(new URLSearchParams(long.split('?')[1]).get('x_error').length, 200);
});
