// lib/orderView.js
// Pure display helpers for order views in the admin console.

export const STEP_LABELS = {
  contact: 'Customer in Zoho',
  items: 'Products in Zoho',
  invoice: 'Invoice',
  mark_sent: 'Mark invoice as sent (no email)',
  payment: 'Payment',
  freight_check: 'Freight check',
};

/**
 * Return the label for a step name.
 */
export function stepLabel(name) {
  return STEP_LABELS[name] || humanise(name);
}

/**
 * Return the human-readable status label.
 */
export function statusLabel(status) {
  switch (status) {
    case 'pending': return 'Waiting';
    case 'preview': return 'Preview only';
    case 'awaiting_approval': return 'Needs your approval';
    case 'approved': return 'Approved';
    case 'sent': return 'Sent';
    case 'failed': return 'Failed';
    case 'done': return 'Done';
    case 'skipped': return 'Not needed';
    default: return humanise(status);
  }
}

/**
 * Return the tone for a status.
 */
export function statusTone(status) {
  switch (status) {
    case 'done':
    case 'sent':
      return 'good';
    case 'awaiting_approval':
    case 'approved':
    case 'preview':
      return 'warn';
    case 'failed':
      return 'bad';
    default:
      return 'muted';
  }
}

/**
 * Return the order status label.
 */
export function orderStatusLabel(status) {
  switch (status) {
    case 'recorded': return 'Recorded';
    case 'in_progress': return 'In progress';
    case 'attention': return 'Needs attention';
    case 'complete': return 'Complete';
    default: return humanise(status);
  }
}

/**
 * Return the tone for an order status.
 */
export function orderStatusTone(status) {
  switch (status) {
    case 'complete':
      return 'good';
    case 'attention':
      return 'bad';
    case 'in_progress':
      return 'warn';
    default:
      return 'muted';
  }
}

/**
 * Format cents into a currency string.
 */
export function cents(value) {
  if (value == null || Number.isNaN(value)) return '—';
  return '$' + (value / 100).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const KIND_LABELS = {
  contact: 'Create the customer',
  item: 'Create a product',
  invoice: 'Create the invoice',
  invoice_status: 'Mark the invoice as sent (no email is sent)',
  payment: 'Record the payment',
};

/**
 * Describe a call with its kind, method and path.
 */
export function describeCall(call) {
  return (KIND_LABELS[call.kind] || call.kind) + ' (' + call.method + ' ' + call.path + ')';
}

/**
 * Return the next step that is not done or skipped.
 */
export function nextStep(steps) {
  return [...steps].sort((a, b) => (a.seq || 0) - (b.seq || 0)).find((step) => step.status !== 'done' && step.status !== 'skipped') || null;
}

/**
 * Determine which buttons to show for a step. held: the order's card fraud hold is on, and the backend refuses
 * every step until it is released (Robert, 10 December 2026), so no step offers Prepare or Approve.
 */
export function stepButtons(step, steps, { held = false } = {}) {
  if (held) return { prepare: false, approve: false };
  const n = nextStep(steps);
  if (!n || n.name !== step.name) return { prepare: false, approve: false };
  return {
    prepare: step.status === 'pending',
    approve: ['awaiting_approval', 'preview', 'failed'].includes(step.status),
  };
}

/**
 * What to say after Prepare or Approve: { message } when it worked, { error } when it did not. The backend answers
 * 200 for a step that ran and failed, or was only a preview, so the words come from the step's own result.
 */
export function stepOutcome(stepName, action, data) {
  const label = stepLabel(stepName);
  if (action === 'prepare') {
    const step = (data?.steps || []).find((s) => s.name === stepName);
    if (step?.status === 'failed') return { error: `${label}: could not be prepared.${step.error ? ` ${step.error}` : ''}` };
    return { message: `${label}: prepared. Check it below, then approve it.` };
  }
  const result = data?.result || {};
  const detail = result.message ? ` ${result.message}` : '';
  switch (result.status) {
    case 'done': return { message: `${label}: done.${detail}` };
    case 'skipped': return { message: `${label}: not needed.${detail}` };
    case 'failed': return { error: `${label}: failed.${detail}` };
    case 'preview':
    case 'awaiting_approval': return { error: `${label}: not sent.${detail}` };
    default: return { error: `${label}: the result was not reported. Check the step below.` };
  }
}

/**
 * Build a query string for the orders API.
 */
export function buildOrdersQuery(filters) {
  const { status, mode, q, stage, at_stage: atStage, stuck, page } = filters;
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (mode) params.append('mode', mode);
  if (stage) params.append('stage', stage);
  if (atStage) params.append('at_stage', atStage);
  if (stuck) params.append('stuck', '1');
  if (q) params.append('q', q);
  if (page && page > 1) params.append('page', page);
  const query = params.toString();
  return query ? '?' + query : '';
}

export const PAGE_SIZE = 50;

/**
 * Convert a page number to the skip value for API.
 */
export function pageToSkip(page) {
  return (Math.max(1, Number(page) || 1) - 1) * PAGE_SIZE;
}

/**
 * Return the tone for an alert severity.
 */
export function alertTone(severity) {
  return severity === 'problem' ? 'bad' : 'muted';
}

/**
 * Humanise a string by turning underscores into spaces and capitalizing first letter.
 */
function humanise(str) {
  const spaced = String(str).replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
// What will be sent, in plain English (Robert, 30 November 2026): each Zoho call as a title and
// label/value rows, from the payloads built in the backend's services/zoho_payloads.py.
function dollars(value) {
  const n = Number(value);
  return Number.isFinite(n) ? '$' + n.toFixed(2) : '-';
}

function addressLine(a) {
  if (!a || typeof a !== 'object') return '-';
  return [a.address, a.street2, a.city, a.state, a.zip, a.country].filter(Boolean).join(', ') || '-';
}

export function callSummary(call) {
  const p = (call && call.payload) || {};
  const rows = [];
  let title = describeCall(call || {});
  switch (call && call.kind) {
    case 'contact': {
      const person = (p.contact_persons || [])[0] || {};
      title = 'Create the customer in Zoho';
      rows.push(['Name', p.contact_name || '-']);
      rows.push(['Type', p.customer_sub_type === 'business' ? 'Business' : 'Individual']);
      rows.push(['Email', person.email || '-']);
      rows.push(['Phone', person.phone || '-']);
      rows.push(['Billing address', addressLine(p.billing_address)]);
      rows.push(['Delivery address', addressLine(p.shipping_address)]);
      if (p.notes) rows.push(['Notes', p.notes]);
      break;
    }
    case 'item':
      title = 'Create the product in Zoho';
      rows.push(['SKU', p.sku || '-']);
      rows.push(['Name', p.name || '-']);
      rows.push(['Selling price (inc GST)', dollars(p.rate)]);
      rows.push(['Our cost', p.purchase_rate !== undefined ? dollars(p.purchase_rate) : 'not sent']);
      break;
    case 'invoice':
      title = 'Create the invoice in Zoho';
      rows.push(['Reference', p.reference_number || '-']);
      if (p.date) rows.push(['Date', p.date]);
      (p.line_items || []).forEach((li) => {
        rows.push(['Line', `${li.quantity} x ${li.name} at ${dollars(li.rate)}`]);
      });
      if (p.shipping_charge !== undefined) rows.push(['Freight', dollars(p.shipping_charge)]);
      if (p.discount) rows.push(['Discount', dollars(p.discount)]);
      rows.push(['Prices', p.is_inclusive_tax ? 'include GST' : 'exclude GST']);
      if (p.notes) rows.push(['Notes', p.notes]);
      break;
    case 'invoice_status':
      title = 'Mark the invoice as sent in Zoho';
      rows.push(['Email to the customer', 'none: Zoho does not email it']);
      break;
    case 'payment':
      title = 'Record the payment in Zoho';
      rows.push(['Amount', dollars(p.amount)]);
      rows.push(['Paid by', p.payment_mode === 'creditcard' ? 'Card (Stripe)' : (p.payment_mode || '-')]);
      if (p.date) rows.push(['Date', p.date]);
      rows.push(['Reference', p.reference_number || '-']);
      rows.push(['Applied to the invoice', dollars(((p.invoices || [])[0] || {}).amount_applied)]);
      break;
    default:
      break;
  }
  return { title, rows };
}
