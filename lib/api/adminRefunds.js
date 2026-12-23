import { backendFetch } from './client.js';

const post = (token, path, body) => backendFetch(path, { token, method: 'POST', ...(body ? { body } : {}) });
const one = (id) => `/staff/refunds/${encodeURIComponent(id)}`;

export async function fetchRefunds(token, orderId) {
  return await backendFetch(`/staff/orders/${encodeURIComponent(orderId)}/refunds`, { token, method: 'GET' });
}

export async function createRefund(token, orderId, body) {
  return await post(token, `/staff/orders/${encodeURIComponent(orderId)}/refunds`, body);
}

export async function approveRefund(token, refundId) {
  return await post(token, `${one(refundId)}/approve`);
}

// What to look up in Stripe when the answer was lost. Changes nothing.
export async function fetchStripeCheck(token, refundId) {
  return await post(token, `${one(refundId)}/stripe-check`);
}

export async function reportStripeResult(token, refundId, result) {
  return await post(token, `${one(refundId)}/stripe-result`, result);
}

// credit-note (make it again), zoho-refund (record it again) or cancel
export async function refundAction(token, refundId, action) {
  return await post(token, `${one(refundId)}/${action}`);
}
