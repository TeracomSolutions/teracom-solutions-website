// The stage strip on each order (Robert, 2026-10-25): the same eleven stages the backend works out
// (services/order_stages.py), how each state reads and which colour it gets.

export const STAGES = [
  ['paid', 'Paid'],
  ['customer', 'Customer in Zoho'],
  ['products', 'Products in the store and Zoho'],
  ['prices', 'Prices on the Zoho items'],
  ['invoice', 'Invoice created'],
  ['invoice_sent', 'Invoice marked sent'],
  ['payment', 'Payment recorded'],
  ['po_raised', 'Supplier order raised'],
  ['po_sent', 'Supplier order sent'],
  ['shipped', 'Shipped with tracking'],
  ['complete', 'Complete'],
];

const LABELS = Object.fromEntries(STAGES);

export function stageName(key) {
  return LABELS[key] || String(key || '');
}

const STATE_TEXT = {
  done: 'Done',
  skipped: 'Not needed',
  preview: 'Preview only',
  waiting: 'Waiting for you',
  failed: 'Problem',
  not_started: 'Not started',
};

export function stageStateText(state) {
  return STATE_TEXT[state] || String(state || '');
}

export function stageTone(state) {
  if (state === 'done') return 'good';
  if (state === 'failed') return 'bad';
  if (state === 'waiting' || state === 'preview') return 'warn';
  return 'muted';
}

// One character per state for the compact strip on the orders list (the colour and the hover text say the rest).
export function stageMark(state) {
  return { done: '✓', skipped: '–', preview: '◐', waiting: '…', failed: '!', not_started: '○' }[state] || '○';
}

// What the button on a stage does: prepare a step that has not started, approve one that is waiting or
// previewed, retry one that failed, or go to the supplier order panel.
export function stageButton(stage) {
  const action = stage && stage.action;
  // 15 December 2026 (Robert): before any supplier order exists the supplier stages had no button, so nothing said
  // where to go next. Until they are done they link down to the Supplier purchase orders section.
  if (!action && stage && ['po_raised', 'po_sent'].includes(stage.key) && !['done', 'skipped'].includes(stage.state)) {
    return { kind: 'link', label: 'Go to supplier purchase orders', href: '#purchase-orders' };
  }
  if (!action) return null;
  if (action.kind === 'purchase_orders') return { kind: 'link', label: 'Open supplier orders', href: '#purchase-orders' };
  if (action.kind === 'ship') return { kind: 'ship', label: 'Mark shipped' };
  if (action.kind === 'tracking') return { kind: 'ship', label: 'Add tracking' };
  if (action.kind === 'complete') return { kind: 'complete', label: 'Mark complete' };
  if (action.kind !== 'step') return null;
  if (stage.state === 'not_started') return { kind: 'prepare', step: action.name, label: 'Prepare' };
  if (stage.state === 'failed') return { kind: 'approve', step: action.name, label: 'Retry' };
  return { kind: 'approve', step: action.name, label: 'Approve' };
}

// What the strip shows on each stage, and the one thing to press (Robert, 10 December 2026: an order paid on
// 27 November and held by the card fraud check showed "Customer in Zoho: Waiting for you" with an Approve the
// backend refuses while it is held, Prepare on every later stage although only the next step can be prepared, and
// "Stuck: nothing has moved for a day"). held: the order's card fraud hold is on (detail.hold.held). Returns the
// stages, each with `button` (or null) and, when held, the hold's words and link on Paid (which keeps its own state:
// the payment is done, it is the order that waits).
export const HOLD_LINE = 'On hold: check it, then release the hold';
export const HOLD_NOTE = 'On hold by the card fraud check. First check the payment in Stripe (and with the customer if unsure), '
  + 'then press "I have checked it: release the hold" below. The steps wait until then, and then run in order.';
export const RELEASE_BUTTON = { kind: 'link', label: 'Check it, then release the hold', href: '#order-hold' };

const FINISHED = ['done', 'skipped'];

export function stripView(stages, { held = false } = {}) {
  const list = Array.isArray(stages) ? stages : [];
  if (held) {
    return list.map((stage, i) => (i === 0
      ? { ...stage, note: HOLD_NOTE, error: null, button: RELEASE_BUTTON }
      : { ...stage, button: null }));
  }
  // Only the next order step can be prepared or approved (the backend refuses any other), so only it has a button.
  const next = list.find((stage) => stage?.action?.kind === 'step' && !FINISHED.includes(stage.state));
  // The jump to the supplier orders shows only when every stage before it is finished: it is then the next thing.
  const firstOpen = list.findIndex((stage) => !FINISHED.includes(stage?.state));
  return list.map((stage, i) => {
    const button = stageButton(stage);
    const isStep = stage?.action?.kind === 'step';
    const isJump = !stage?.action && button?.kind === 'link';
    if (isJump && i !== firstOpen) return { ...stage, button: null };
    // Mark shipped and Mark complete only when they are the next thing; Add tracking stays available.
    if ((stage?.action?.kind === 'ship' || stage?.action?.kind === 'complete') && i !== firstOpen) return { ...stage, button: null };
    return { ...stage, button: isStep && stage !== next ? null : button };
  });
}

// The heading's warning: the hold comes first; otherwise stuck when nothing has moved for a day.
export function stripWarning({ held = false, stuck = false } = {}) {
  if (held) return HOLD_LINE;
  if (stuck) return 'Stuck: nothing has moved for a day';
  return '';
}
