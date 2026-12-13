/*
 * Session expansions to fetch when the full Stripe session is fetched
 */
export const SESSION_EXPANSIONS = ['line_items.data.price.product', 'shipping_cost.shipping_rate'];

/*
 * Should we forward orders to the order flow?
 */
// On unless ORDER_FLOW_FORWARD is 'false' (Robert, 26 November 2026: a paid order must always reach the backend).
export function shouldForward(env) { return String((env && env.ORDER_FLOW_FORWARD) || '').trim().toLowerCase() !== 'false'; }

/*
 * Build the body for forwarding a Stripe session to the order flow
 */
export function buildForwardBody(session, eventId) {
  if (!session || typeof session !== 'object' || typeof session.id !== 'string') {
    throw new Error('The Stripe session has no id');
  }
  return { session, event_id: eventId || null };
}

/*
 * Describe the result of forwarding to the order flow
 */
export function describeForwardResult(result) {
  if (result && result.recorded === true) {
    return 'Order ' + result.order_id + (result.created ? ' recorded' : ' already recorded');
  } else if (result && result.recorded === false) {
    return 'Order flow not recording: ' + (result.reason || 'switched off');
  } else {
    return 'Unexpected answer from the order flow';
  }
}
/*
 * A paid subscription renewal (Stripe invoice.paid, billing_reason subscription_cycle) in the shape of a Checkout
 * Session, so the backend records it as an order like any checkout (backend services/orders.parse_session). Its id
 * is the Stripe invoice id: one order, and one Zoho invoice, per renewal however often Stripe sends the event.
 */
export function renewalAsSession(invoice, product, metadata = {}) {
  if (!invoice || typeof invoice.id !== 'string') throw new Error('The Stripe invoice has no id');
  const paid = Number(invoice.amount_paid) || 0;
  const intent = typeof invoice.payment_intent === 'string' ? invoice.payment_intent : invoice.payment_intent?.id;
  return {
    id: invoice.id,
    payment_intent: intent || '',
    livemode: Boolean(invoice.livemode),
    currency: (invoice.currency || 'aud').toLowerCase(),
    amount_total: paid,
    amount_subtotal: paid,
    customer_details: { email: invoice.customer_email || null, name: invoice.customer_name || null },
    metadata: { ...metadata, renewalOf: typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id || '' },
    line_items: {
      data: [{
        description: `${product.name} — renewal`,
        quantity: 1,
        amount_subtotal: paid,
        price: { unit_amount: paid, product: { name: `${product.name} — renewal`, metadata: { sku: product.sku || '' } } },
      }],
    },
  };
}
