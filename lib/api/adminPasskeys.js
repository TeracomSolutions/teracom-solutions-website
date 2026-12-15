// Server-only. Passkey (WebAuthn) API calls for the admin console.
if (typeof window !== 'undefined') {
  throw new Error('lib/api/adminPasskeys.js must only be used on the server.');
}

import { backendFetch } from './client.js';

// Start a passkey login flow: returns the options for navigator.credentials.create/get
export async function passkeyLoginStart(clientIp) {
  return backendFetch('/staff/passkey/login/start', {
    method: 'POST',
    body: { client_ip: clientIp },
    headers: {
      'X-Internal-Service-Token': process.env.WEBSITE_FRONTEND_SERVICE_TOKEN || '',
      'X-Client-IP': clientIp,
    },
  });
}

// Complete a passkey login: exchange the assertion for a session
export async function passkeyLoginComplete(loginId, assertion, clientIp) {
  return backendFetch('/staff/passkey/login/complete', {
    method: 'POST',
    body: { login_id: loginId, assertion },
    headers: {
      'X-Internal-Service-Token': process.env.WEBSITE_FRONTEND_SERVICE_TOKEN || '',
      'X-Client-IP': clientIp,
    },
  });
}

// List passkeys for the current user
export async function listPasskeys(token) {
  return backendFetch('/staff/passkeys', { token });
}

// Start registration for a new passkey
export async function passkeyRegistrationStart(token) {
  return backendFetch('/staff/passkeys/register/start', { method: 'POST', token });
}

// Complete registration of a new passkey
export async function passkeyRegistrationComplete(token, registrationId, credential, displayName) {
  return backendFetch('/staff/passkeys/register/complete', {
    method: 'POST',
    token,
    body: { registration_id: registrationId, credential, display_name: displayName },
  });
}

// Remove a passkey
export async function removePasskey(token, passkeyId) {
  return backendFetch(`/staff/passkeys/${passkeyId}`, { method: 'DELETE', token });
}
