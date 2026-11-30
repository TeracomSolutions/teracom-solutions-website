// Server-only API for the Zoho order flow switches (api/staff_zoho_flow.py).
if (typeof window !== 'undefined') {
  throw new Error('lib/api/adminZohoFlow.js must only be used on the server.');
}
import { backendFetch } from './client.js';

export async function fetchZohoFlow(token) {
  return backendFetch('/staff/connections/zoho-flow', { token });
}

export async function saveZohoFlow(token, body) {
  return backendFetch('/staff/connections/zoho-flow', { method: 'PUT', token, body });
}

// GST codes read from Zoho Books (backend 1.93.2).
export async function fetchZohoTaxes(token) {
  return backendFetch('/staff/connections/zoho-flow/taxes', { token });
}

// Cost accounts read from the Zoho Books chart of accounts (backend 1.95.0).
export async function fetchZohoCostAccounts(token) {
  return backendFetch('/staff/connections/zoho-flow/accounts', { token });
}
