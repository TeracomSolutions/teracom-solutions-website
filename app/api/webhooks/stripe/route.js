import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { findProductAsync } from '@/lib/catalogue';
import { linkLicenceBillingReference } from '@/lib/api/commerceLicensing';
import { recordCouponRedemption } from '@/lib/api/coupons';
import { checkOrderRisk, forwardCheckoutSession, forwardCheckoutEvent, notifyOrder } from '@/lib/api/orderFlow';
import { holdMetadata, riskRequest } from '@/lib/orderRisk';
import { SESSION_EXPANSIONS, shouldForward, describeForwardResult, renewalAsSession } from '@/lib/orderFlowForward';

export const runtime = 'nodejs';

// Commerce-to-Licensing Lifecycle Automation, Phase 1 (Wave 2 Workstream 5).
// Previously only checkout.session.completed was handled at all — every
// other Stripe event this endpoint received (invoice.paid on a subscription
// renewal, a failed payment, a subscription update/cancellation) was
// silently acknowledged with `{received: true}` and then simply dropped,
// with no Zoho sync and no record anywhere. That blindness is the bug this
// workstream fixes. Scope is deliberately narrow: sync each event's real
// outcome to the backend's order flow (which makes the Zoho records), and — only when
// a commerce event carries a known Teracom licenceId in Stripe metadata —
// best-effort link it to that Licence via linkLicenceBillingReference.
// Most purchases carry no licenceId at all today (see
// app/api/checkout/route.js), which is expected, not an error.

async function resolveSubscriptionMetadata(invoice) {
  // Since the 2022-11-15 Stripe API version, invoices embed a
  // subscription_details.metadata snapshot directly — avoids a second API
  // round trip in the common case. Falls back to fetching the Subscription
  // object only if that snapshot isn't present.
  if (invoice.subscription_details?.metadata) {
    return invoice.subscription_details.metadata;
  }

  if (!invoice.subscription) return {};

  try {
    const subscriptionId =
      typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription.id;
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    return subscription.metadata || {};
  } catch (error) {
    console.error('Unable to retrieve subscription metadata for invoice', invoice.id, error);
    return {};
  }
}

function customerIdOf(customer) {
  return typeof customer === 'string' ? customer : customer?.id;
}

async function linkIfKnownLicence({ licenceId, customerId, subscriptionId, invoiceReference }) {
  if (!licenceId || !customerId) return;

  try {
    await linkLicenceBillingReference({
      licenceId,
      externalBillingProvider: 'stripe',
      externalCustomerId: customerId,
      externalSubscriptionId: subscriptionId,
      externalInvoiceReference: invoiceReference,
    });
  } catch (error) {
    // Best-effort: a Teracom licence link failing to write must never
    // block the order handling above, and must never cause this handler to
    // throw (which would make Stripe retry the whole webhook delivery).
    console.error('Failed to link licence billing reference', error);
  }
}

/**
 * Mark a discount code as used, now that the money has actually moved.
 *
 * Deliberately not done when the code is applied in the cart: a code that is
 * typed but never paid for must not consume a redemption, or a single-use
 * code could be burned by anyone who opened the checkout page.
 *
 * The backend keys this on the Stripe session id, so a redelivered event --
 * which Stripe makes no promise not to send -- records one redemption, not
 * two. Failures here are logged and swallowed: the customer has paid, and
 * throwing would make Stripe retry the whole handler and re-run the order
 * sync alongside it.
 */
async function recordCouponUse(session) {
  const code = session.metadata?.couponCode;
  if (!code) return;

  try {
    await recordCouponRedemption({
      code,
      stripeSessionId: session.id,
      customerId: session.metadata?.teracomCustomerId || null,
      discountCents: Number(session.metadata?.couponDiscountCents) || 0,
      subtotalCents: Number(session.metadata?.couponSubtotalCents) || 0,
    });
  } catch (error) {
    console.error('Could not record the coupon redemption for session', session.id, error);
  }
}

// Sales > Carts: a paid checkout marks the customer's saved cart as converted; an expired or failed one is
// recorded with what was in it (the backend does nothing while those are switched off). Never throws, so
// Stripe is not made to retry the whole event.
async function recordCheckoutEvent(kind, event) {
  try {
    let session = event.data.object;
    if (kind !== 'completed') {
      session = await stripe.checkout.sessions.retrieve(session.id, { expand: ['line_items.data.price.product'] });
    }
    await forwardCheckoutEvent(kind, session, event.id);
  } catch (error) {
    console.error('Could not record the checkout for Sales > Carts', event.id, error?.message || error);
  }
}

// The card fraud check on every paid store checkout (lib/orderRisk.js, backend
// services/order_risk.py): the backend holds a risky order, emails the reasons and
// blocks its order steps until released in Sales; the payment is marked in Stripe too.
// Never throws: a failed check must not lose the order.
async function checkCardRisk(session) {
  try {
    const intentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
    if (!intentId) return;
    const intent = await stripe.paymentIntents.retrieve(intentId, { expand: ['latest_charge'] });
    const charge = intent.latest_charge && typeof intent.latest_charge === 'object' ? intent.latest_charge : null;
    const result = await checkOrderRisk(riskRequest(session, charge));
    if (result?.hold) {
      await stripe.paymentIntents.update(intentId, { metadata: holdMetadata(result.reasons) });
      console.warn('Order held by the card fraud check', session.id, result.reasons.join(' | '));
    }
  } catch (error) {
    console.error('Card fraud check failed', session?.id, error instanceof Error ? error.message : error);
  }
}

// The Zoho Books contact and invoice for a paid checkout are made by the backend's order flow, from the order
// forwardToOrderFlow records (Sales > Orders: its contact, items, invoice and payment steps, once per Stripe
// session). The backend holds the one Zoho connection (13 December 2026); this site holds no Zoho keys.
async function handleCheckoutSessionCompleted(session) {
  await recordCouponUse(session);

  if (session.metadata?.cartCheckout === 'true') {
    await checkCardRisk(session);
  }

  await linkIfKnownLicence({
    licenceId: session.metadata?.licenceId,
    customerId: customerIdOf(session.customer),
    subscriptionId: customerIdOf(session.subscription),
    invoiceReference: session.id,
  });
}

// A subscription renewal goes to the backend's order flow as an order of its own, keyed on the Stripe invoice id,
// so its Zoho invoice is made there once however often Stripe sends the event. Never throws.
async function forwardRenewal(invoice, product, metadata, eventId) {
  if (!shouldForward(process.env)) return;
  try {
    const result = await forwardCheckoutSession(renewalAsSession(invoice, product, metadata), eventId);
    console.log(describeForwardResult(result));
  } catch (error) {
    console.error('Renewal order forward failed', invoice.id, error instanceof Error ? error.message : error);
  }
}

async function handleInvoicePaid(invoice, eventId) {
  // Only the recurring-renewal case is new here — the very first invoice on
  // a subscription checkout is already recorded via checkout.session.completed;
  // recording it here too would double it in Zoho.
  if (invoice.billing_reason !== 'subscription_cycle') return;

  const metadata = await resolveSubscriptionMetadata(invoice);
  const product = await findProductAsync(metadata.productId);

  if (product && invoice.customer_email) {
    await forwardRenewal(invoice, product, metadata, eventId);
  }

  await linkIfKnownLicence({
    licenceId: metadata.licenceId,
    customerId: customerIdOf(invoice.customer),
    subscriptionId: customerIdOf(invoice.subscription),
    invoiceReference: invoice.id,
  });
}

async function handleInvoicePaymentFailed(invoice) {
  // No automated dunning/notification flow exists yet — out of Phase 1's
  // scope (WAVE2_IMPLEMENTATION_PLAN.md §5). Logged clearly so this event
  // is no longer silently dropped, which is the concrete blindness bug
  // this workstream exists to fix for this event type.
  console.error('Stripe invoice payment failed', {
    invoiceId: invoice.id,
    customerEmail: invoice.customer_email,
    subscriptionId: customerIdOf(invoice.subscription),
    attemptCount: invoice.attempt_count,
  });
}

async function handleSubscriptionUpdated(subscription) {
  console.info('Stripe subscription updated', {
    subscriptionId: subscription.id,
    status: subscription.status,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
  });

  await linkIfKnownLicence({
    licenceId: subscription.metadata?.licenceId,
    customerId: customerIdOf(subscription.customer),
    subscriptionId: subscription.id,
  });
}

async function handleSubscriptionDeleted(subscription) {
  console.info('Stripe subscription cancelled', {
    subscriptionId: subscription.id,
    customerId: customerIdOf(subscription.customer),
  });
}

// Emails every paid order to the sales address (Business profile), whatever ORDER_FLOW_FORWARD says:
// a paid order on 12 November 2026 was only ever seen in Stripe. Never throws.
async function emailOrderToSales(event) {
  try {
    const session = await stripe.checkout.sessions.retrieve(event.data.object.id, { expand: SESSION_EXPANSIONS });
    const result = await notifyOrder(session, event.id);
    if (!result?.sent && result?.reason !== 'already sent') console.error('New order email not sent', session.id, result?.reason || '');
  } catch (error) {
    console.error('New order email failed', event.data.object?.id, error instanceof Error ? error.message : error);
  }
}

// Records a completed checkout in the backend (Sales). Always on; ORDER_FLOW_FORWARD=false is an emergency off.
// Never throws: the existing handling above must not depend on it.
async function forwardToOrderFlow(event) {
  if (!shouldForward(process.env)) return;
  try {
    const session = await stripe.checkout.sessions.retrieve(event.data.object.id, { expand: SESSION_EXPANSIONS });
    const result = await forwardCheckoutSession(session, event.id);
    console.log(describeForwardResult(result));
  } catch (error) {
    console.error('Order flow forward failed', error);
  }
}

export async function POST(req) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: 'Missing webhook signature or secret' }, { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Invalid webhook' }, { status: 400 });
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      // Security review 2026-11-20: a delayed payment method completes the session before the money arrives
      // (payment_status "unpaid"); it is acted on when async_payment_succeeded says it has cleared.
      if (!['paid', 'no_payment_required'].includes(event.data.object?.payment_status)) break;
      await emailOrderToSales(event);
      await handleCheckoutSessionCompleted(event.data.object);
      await forwardToOrderFlow(event);
      await recordCheckoutEvent('completed', event);
      break;
    case 'checkout.session.expired':
      await recordCheckoutEvent('expired', event);
      break;
    case 'checkout.session.async_payment_failed':
      await recordCheckoutEvent('failed', event);
      break;
    case 'invoice.paid':
      await handleInvoicePaid(event.data.object, event.id);
      break;
    case 'invoice.payment_failed':
      await handleInvoicePaymentFailed(event.data.object);
      break;
    case 'customer.subscription.updated':
      await handleSubscriptionUpdated(event.data.object);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionDeleted(event.data.object);
      break;
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
