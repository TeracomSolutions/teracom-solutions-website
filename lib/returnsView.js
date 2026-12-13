// Returns: the shared rules for the admin Returns page and the customer's return form (Robert, 13 December 2026).

export const RETURN_ACTIONS = ['approve', 'reject', 'received', 'refund', 'cancel'];

export const STATUS_TONES = {
  requested: 'warning', approved: 'info', rejected: 'muted', received: 'info', refund_pending: 'warning',
  refunded: 'success', cancelled: 'muted',
};

// What a person can do next with a return, in order.
export function nextActions(ret) {
  if (!ret) return [];
  if (ret.status === 'requested') return ['approve', 'reject', 'cancel'];
  if (ret.status === 'approved') return ['received', 'cancel'];
  if (ret.status === 'received' && !ret.refund_id) return ['refund'];
  return [];
}

// Picked lines: whole numbers from 0 to what can come back, nothing else; only the lines with a quantity.
export function cleanPicks(lines, limits = {}) {
  return (Array.isArray(lines) ? lines : [])
    .slice(0, 200)
    .map((l) => {
      const id = String(l?.line_id || '');
      let qty = Math.max(0, Math.floor(Number(l?.quantity) || 0));
      if (Object.prototype.hasOwnProperty.call(limits, id)) qty = Math.min(qty, Math.max(0, Number(limits[id]) || 0));
      const out = { line_id: id, quantity: qty };
      if (l && typeof l.restock === 'boolean') out.restock = l.restock;
      return out;
    })
    .filter((l) => l.line_id && l.quantity > 0);
}

// The body each action sends to the backend, from what the form gave.
export function actionBody(action, form = {}) {
  if (action === 'approve') return { note: String(form.note || '').slice(0, 2000), refund_freight: Boolean(form.refund_freight), lines: cleanPicks(form.lines) };
  if (action === 'reject') return { note: String(form.note || '').slice(0, 2000) };
  if (action === 'received') return { lines: cleanPicks(form.lines) };
  return undefined;
}

export const ACTION_LABELS = {
  approve: 'Approve return', reject: 'Do not approve', received: 'Goods received: raise the refund',
  refund: 'Raise the refund again', cancel: 'Cancel return',
};
