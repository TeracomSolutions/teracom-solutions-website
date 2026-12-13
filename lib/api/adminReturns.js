// Returns on store orders (backend api/staff_returns.py, Robert 13 December 2026). Server-only.
if (typeof window !== 'undefined') {
  throw new Error('lib/api/adminReturns.js must only be used on the server.');
}

import { backendFetch } from './client.js';
import { RETURN_ACTIONS } from '../returnsView.js';

export async function fetchReturns(token, status = '') {
  const q = status ? `?status=${encodeURIComponent(status)}` : '';
  return backendFetch(`/staff/returns${q}`, { token, method: 'GET' });
}

export async function fetchOrderReturns(token, orderId) {
  return backendFetch(`/staff/orders/${encodeURIComponent(orderId)}/returns`, { token, method: 'GET' });
}

export async function raiseReturn(token, orderId, body) {
  return backendFetch(`/staff/orders/${encodeURIComponent(orderId)}/returns`, { token, method: 'POST', body });
}

// approve, reject, received, refund (raise the refund again) or cancel
export async function returnAction(token, returnId, action, body) {
  if (!RETURN_ACTIONS.includes(action)) throw new Error('Unknown return action');
  return backendFetch(`/staff/returns/${encodeURIComponent(returnId)}/${action}`, { token, method: 'POST', ...(body ? { body } : {}) });
}
