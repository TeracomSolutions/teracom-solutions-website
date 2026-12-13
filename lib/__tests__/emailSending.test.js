import test from 'node:test';
import assert from 'node:assert/strict';

import { EMAIL_METHODS, emailFieldLabel, emailFieldsFor, emailMethodLabel, visibleFields } from '../emailSending.js';
import { INSTRUCTIONS, isOfficialUrl } from '../connectionInstructions.js';

// The fields the backend sends for the Email sending card (services/connections.py, "email").
const BACKEND_FIELDS = ['method', 'host', 'port', 'use_tls', 'username', 'password', 'from_email', 'from_name', 'tenant_id', 'client_id', 'client_secret']
  .map((name) => ({ name, label: `backend ${name}`, secret: ['password', 'client_secret'].includes(name) }));

test('the two methods are the backend ones, mail server first', () => {
  assert.deepEqual(EMAIL_METHODS.map((m) => m.value), ['smtp', 'm365_graph']);
  assert.equal(emailMethodLabel('smtp'), 'Mail server with password');
  assert.equal(emailMethodLabel('m365_graph'), 'Microsoft 365 through Microsoft Graph');
  assert.equal(emailMethodLabel('other'), 'other');
});

test('a mail server shows host, port, TLS, username and password', () => {
  assert.deepEqual(emailFieldsFor('smtp'), ['method', 'host', 'port', 'use_tls', 'username', 'password', 'from_email', 'from_name']);
});

test('Microsoft Graph shows the app registration and hides the mail server boxes', () => {
  const graph = emailFieldsFor('m365_graph');
  assert.deepEqual(graph, ['method', 'tenant_id', 'client_id', 'client_secret', 'from_email', 'from_name']);
  for (const hidden of ['host', 'port', 'use_tls', 'username', 'password']) assert.ok(!graph.includes(hidden), hidden);
});

test('an unknown or blank method falls back to the mail server', () => {
  assert.deepEqual(emailFieldsFor(''), emailFieldsFor('smtp'));
  assert.deepEqual(emailFieldsFor(undefined), emailFieldsFor('smtp'));
  assert.deepEqual(emailFieldsFor('carrier pigeon'), emailFieldsFor('smtp'));
});

test('the email form shows the chosen method in its own order; other cards are not filtered', () => {
  assert.deepEqual(visibleFields('email', BACKEND_FIELDS, { method: 'm365_graph' }).map((f) => f.name),
    ['method', 'tenant_id', 'client_id', 'client_secret', 'from_email', 'from_name']);
  // A field the backend did not send is skipped, not invented.
  assert.deepEqual(visibleFields('email', BACKEND_FIELDS.filter((f) => f.name !== 'from_name'), { method: 'm365_graph' }).map((f) => f.name),
    ['method', 'tenant_id', 'client_id', 'client_secret', 'from_email']);
  assert.deepEqual(visibleFields('email', BACKEND_FIELDS, { method: 'smtp' }).map((f) => f.name),
    ['method', 'host', 'port', 'use_tls', 'username', 'password', 'from_email', 'from_name']);
  assert.equal(visibleFields('stripe', BACKEND_FIELDS, {}).length, BACKEND_FIELDS.length);
  assert.deepEqual(visibleFields('email', undefined, {}), []);
});

test('short labels for the Graph boxes; the backend label for anything else', () => {
  assert.equal(emailFieldLabel('email', { name: 'tenant_id', label: 'long' }), 'Tenant ID');
  assert.equal(emailFieldLabel('email', { name: 'client_id', label: 'long' }), 'Client ID');
  assert.equal(emailFieldLabel('email', { name: 'client_secret', label: 'long' }), 'Client secret');
  assert.equal(emailFieldLabel('email', { name: 'from_email', label: 'long' }), 'From address');
  assert.equal(emailFieldLabel('email', { name: 'from_name', label: 'long' }), 'From name');
  assert.equal(emailFieldLabel('email', { name: 'method', label: 'long' }), 'Method');
  assert.equal(emailFieldLabel('email', { name: 'host', label: 'Mail server' }), 'Mail server');
  assert.equal(emailFieldLabel('stripe', { name: 'client_id', label: 'Stripe thing' }), 'Stripe thing');
});

test('Email sending has the Graph steps, from Microsoft pages, as a second set', () => {
  const email = INSTRUCTIONS.email;
  assert.ok(Array.isArray(email.graph?.steps) && email.graph.steps.length > 0);
  const text = email.graph.steps.join(' ');
  for (const words of ['Microsoft Entra', 'Mail.Send', 'admin consent', 'client secret', 'New-ServicePrincipal', 'New-ManagementScope',
    'New-ManagementRoleAssignment', 'Application Mail.Send']) {
    assert.ok(text.includes(words), words);
  }
  assert.ok(email.graph.sources.length >= 2);
  for (const source of [...email.sources, ...email.graph.sources]) {
    assert.ok(isOfficialUrl(source.url), source.url);
    assert.match(source.checked, /^\d{4}-\d{2}-\d{2}$/);
  }
  const urls = email.graph.sources.map((s) => s.url);
  assert.ok(urls.includes('https://learn.microsoft.com/en-us/graph/api/user-sendmail'));
  assert.ok(urls.includes('https://learn.microsoft.com/en-us/exchange/permissions-exo/application-rbac'));
});
