// Server-only. The Social area of the console: the accounts we post to and
// show in the footer, and the updates sent to the networks and to consenting
// customers. Credentials go through to the backend encrypted and are never
// read back (api/staff_social.py).
if (typeof window !== 'undefined') {
  throw new Error('lib/api/adminSocial.js must only be used on the server.');
}

import { BACKEND_API_URL } from '../config.js';
import { ApiError, backendFetch } from './client.js';

const enc = encodeURIComponent;

export async function listSocialAccounts(token) {
  return backendFetch('/staff/social/accounts', { token });
}

// `body` may carry display_name, profile_url, show_on_site and credentials;
// only the ones present change.
export async function updateSocialAccount(token, network, body) {
  return backendFetch(`/staff/social/accounts/${enc(network)}`, { method: 'PUT', token, body });
}

export async function checkSocialAccount(token, network) {
  return backendFetch(`/staff/social/accounts/${enc(network)}/check`, { method: 'POST', token });
}

// Connect Snapchat: the Snap sign-in address, then the code Snap sends back.
export async function snapchatAuthorize(token) {
  return backendFetch('/staff/social/snapchat/authorize', { method: 'POST', token });
}

export async function snapchatExchange(token, code, state) {
  return backendFetch('/staff/social/snapchat/exchange', { method: 'POST', token, body: { code, state } });
}

// Connect to X (OAuth 2.0 with PKCE): the X sign-in address and the Callback URI for the X app, as
// {url, redirect_uri}. accountId is the X account's id, or "x".
export async function xConnect(token, accountId) {
  return backendFetch(`/staff/social/accounts/${enc(accountId)}/x/connect`, { method: 'POST', token });
}

// X sends the browser back with ?code=&state= (or ?error=). The backend saves the tokens and answers with a
// 303 to the Social page (?x=connected or ?x_error=...). That redirect is not followed here: its address is
// returned so the route can send the browser on. A reply that is not a redirect throws an ApiError.
export async function xCallback(token, { code = '', state = '', error = '' } = {}) {
  const url = new URL(`${BACKEND_API_URL}/staff/social/x/callback`);
  if (code) url.searchParams.set('code', code);
  if (state) url.searchParams.set('state', state);
  if (error) url.searchParams.set('error', error);
  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch (cause) {
    throw new ApiError('Unable to reach the Teracom AI backend.', 0, { cause: cause instanceof Error ? cause.message : String(cause) });
  }
  const location = response.headers.get('location');
  if (response.status >= 300 && response.status < 400 && location) return location;
  const text = await response.text().catch(() => '');
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  const detail = body && body.detail;
  throw new ApiError(typeof detail === 'string' ? detail : 'X did not connect.', response.status, { body });
}

export async function clearSocialCredentials(token, network) {
  return backendFetch(`/staff/social/accounts/${enc(network)}/credentials`, { method: 'DELETE', token });
}

export async function listSocialUpdates(token) {
  return backendFetch('/staff/social/updates', { token });
}

export async function createSocialUpdate(token, body) {
  return backendFetch('/staff/social/updates', { method: 'POST', token, body });
}

export async function getSocialUpdate(token, id) {
  return backendFetch(`/staff/social/updates/${enc(id)}`, { token });
}

export async function sendSocialUpdate(token, id) {
  return backendFetch(`/staff/social/updates/${enc(id)}/send`, { method: 'POST', token });
}

export async function cancelSocialUpdate(token, id) {
  return backendFetch(`/staff/social/updates/${enc(id)}/cancel`, { method: 'POST', token });
}

export async function deleteSocialUpdate(token, id) {
  return backendFetch(`/staff/social/updates/${enc(id)}`, { method: 'DELETE', token });
}

export async function mediaTicket(token) {
  return backendFetch('/staff/social/media/ticket', { method: 'POST', token });
}

export async function updateMedia(token, id, body) {
  return backendFetch(`/staff/social/media/${enc(id)}`, { method: 'PATCH', token, body });
}

export async function deleteMedia(token, id) {
  return backendFetch(`/staff/social/media/${enc(id)}`, { method: 'DELETE', token });
}

export async function checkPost(token, body) {
  return backendFetch('/staff/social/check', { method: 'POST', token, body });
}

// New functions for social draft and calendar features
export async function draftFromLink(token, url) {
  return backendFetch('/staff/social/drafts/from-link', { method: 'POST', token, body: { url } });
}

export async function mediaFromUrl(token, url) {
  return backendFetch('/staff/social/media/from-url', { method: 'POST', token, body: { url } });
}

export async function getCadence(token) {
  return backendFetch('/staff/social/cadence', { token });
}

export async function saveCadence(token, rules) {
  return backendFetch('/staff/social/cadence', { method: 'PUT', token, body: rules });
}

export async function getCalendar(token, start, days) {
  return backendFetch(`/staff/social/calendar?start=${encodeURIComponent(start)}&days=${Number(days) || 42}`, { token });
}

export async function nextSlot(token, channels) {
  return backendFetch('/staff/social/next-slot', { method: 'POST', token, body: { channels } });
}

export async function checkTime(token, body) {
  return backendFetch('/staff/social/check-time', { method: 'POST', token, body: { 
    channels: body.channels,
    when: body.when,
    exclude_id: body.exclude_id || null
  } });
}
