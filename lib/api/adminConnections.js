// Server-only. Admin -> Connections -- api/staff_connections.py and
// api/monitor_devices.py on the website backend, staff bearer token.
if (typeof window !== 'undefined') {
  throw new Error('lib/api/adminConnections.js must only be used on the server.');
}

import { backendFetch } from './client.js';

export async function listConnections(token) {
  return backendFetch('/staff/connections', { token });
}

export async function testConnection(token, key) {
  return backendFetch(`/staff/connections/${encodeURIComponent(key)}/test`, { method: 'POST', token });
}

export async function saveConnection(token, key, values) {
  return backendFetch(`/staff/connections/${encodeURIComponent(key)}`, { method: 'PUT', token, body: { values } });
}

export async function clearConnection(token, key) {
  return backendFetch(`/staff/connections/${encodeURIComponent(key)}`, { method: 'DELETE', token });
}

export async function startZohoConnect(token) {
  return backendFetch('/staff/connections/zoho_books/authorize', { method: 'POST', token });
}

export async function finishZohoConnect(token, code, state) {
  return backendFetch('/staff/connections/zoho_books/exchange', { method: 'POST', token, body: { code, state } });
}

// Xero, MYOB and QuickBooks: the sign-in address, then the code the platform sends back.
export async function startAccountingConnect(token, key) {
  return backendFetch(`/staff/connections/${encodeURIComponent(key)}/authorize`, { method: 'POST', token });
}

export async function finishAccountingConnect(token, key, body) {
  return backendFetch(`/staff/connections/${encodeURIComponent(key)}/exchange`, { method: 'POST', token, body });
}

// Which accounting platform the business uses.
export async function fetchAccountingPlatform(token) {
  return backendFetch('/staff/connections/accounting-platform', { token });
}

export async function saveAccountingPlatform(token, platform) {
  return backendFetch('/staff/connections/accounting-platform', { method: 'PUT', token, body: { platform } });
}

// What the chosen package can do, whether sending orders to it is built, and when its sign-in expires.
export async function fetchAccountingSummary(token) {
  return backendFetch('/staff/connections/accounting', { token });
}

export async function addDevice(token, body) {
  return backendFetch('/staff/connections/devices', { method: 'POST', token, body });
}

export async function updateDevice(token, deviceId, body) {
  return backendFetch(`/staff/connections/devices/${encodeURIComponent(deviceId)}`, { method: 'PUT', token, body });
}

export async function replaceDeviceToken(token, deviceId) {
  return backendFetch(`/staff/connections/devices/${encodeURIComponent(deviceId)}/token`, { method: 'POST', token });
}

export async function removeDevice(token, deviceId) {
  return backendFetch(`/staff/connections/devices/${encodeURIComponent(deviceId)}`, { method: 'DELETE', token });
}

// The last Test result of Stripe and Turnstile, which the website itself tests:
// status, message and time only, never a key.
export async function fetchWebsiteResults(token) {
  return backendFetch('/staff/connections/website-results', { token });
}

export async function saveWebsiteResult(token, key, result) {
  return backendFetch(`/staff/connections/website-results/${encodeURIComponent(key)}`, {
    method: 'PUT',
    token,
    body: { status: result.status, detail: result.detail || '', checked_at: result.checked_at || null },
  });
}
