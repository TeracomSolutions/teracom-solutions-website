// The signed-in customer's own orders (backend GET /customer/orders). Server-only.
if (typeof window !== 'undefined') {
  throw new Error('lib/api/customerOrders.js must only be used on the server.');
}

import { backendFetch } from './client.js';

export async function fetchMyOrders(token) {
  return backendFetch('/customer/orders', { token });
}

// Returns (backend api/staff_returns.py): the customer's returns, and a new request on one of their orders.
export async function fetchMyReturns(token) {
  return backendFetch('/customer/returns', { token });
}

export async function requestReturn(token, orderId, body) {
  return backendFetch(`/customer/orders/${encodeURIComponent(orderId)}/returns`, { token, method: 'POST', body });
}
