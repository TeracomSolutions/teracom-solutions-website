import { NextResponse } from 'next/server';
import { canBuy, needsWaitConsent } from '@/lib/productDetails';
import { cardOptionsFor } from '@/lib/orderRisk';
import { z } from 'zod';
import { stripe } from '@/lib/stripe';
import { getCatalogue } from '@/lib/catalogue';
import { unitPriceCents } from '@/lib/catalogueMerge';
import { SITE_URL } from '@/lib/config';
import { checkSharedRateLimit, clientIpFromRequest, rateLimitResponse } from '@/lib/rateLimit';
import { cookies } from 'next/headers';
import { CUSTOMER_ACCESS_TOKEN_COOKIE } from '@/lib/customerSession';
import { getCurrentCustomer } from '@/lib/api/customerAuth';
import { validateCoupon } from '@/lib/api/coupons';
import { ApiError } from '@/lib/api/client';
import { quoteFreight } from '@/lib/api/freight';
import { POSTCODE_PATTERN } from '@/lib/freightParcels';

// Same card-testing rationale as app/api/checkout/route.js -- reuses the
// same env vars so both endpoints share one operator-facing knob, but a
// distinct rate-limit bucket key ('cart-checkout:' below) so a burst on one
// endpoint doesn't consume the other's allowance.
const CART_CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS = Number(process.env.CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS) || 10;
const CART_CHECKOUT_RATE_LIMIT_WINDOW_MS = (Number(process.env.CHECKOUT_RATE_LIMIT_WINDOW_SECONDS) || 60) * 1000;

const CartCheckoutRequest = z.object({
  items: z
    .array(
      z.object({
        productId: z.string(),
        quantity: z.number().int().positive().max(20),
      })
    )
    .min(1)
    .max(20),
  // Only the code travels from the browser. What it is worth is decided
  // here, from the catalogue -- a discount amount sent by a client is a
  // suggestion, not a fact.
  couponCode: z.string().max(40).optional(),
  // The postcode the cart priced delivery for. Needed when the cart has a
  // physical item; the price itself is worked out again here.
  postcode: z.string().trim().regex(POSTCODE_PATTERN).optional(),
  // Out-of-stock items the customer ticked to accept the wait for (30 November 2026).
  acceptedOutOfStock: z.array(z.string().max(100)).max(20).optional(),
});

export async function POST(req) {
  const rateLimitKey = `cart-checkout:${clientIpFromRequest(req)}`;
  const rateLimit = await checkSharedRateLimit(rateLimitKey, {
    maxAttempts: CART_CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS,
    windowMs: CART_CHECKOUT_RATE_LIMIT_WINDOW_MS,
  });
  if (!rateLimit.allowed) {
    return rateLimitResponse(rateLimit.retryAfterSeconds, 'Too many checkout attempts. Please try again shortly.');
  }

  // Server-side login check - must be done after rate limit but before zod parse
  const token = (await cookies()).get(CUSTOMER_ACCESS_TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ error: 'Sign in to complete checkout.' }, { status: 401 });
  }

  // Verify the customer token and keep who they are: their pricing tier
  // decides what they are charged, and their id goes on the order.
  let me;
  try {
    me = await getCurrentCustomer(token);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      return NextResponse.json({ error: 'Sign in to complete checkout.' }, { status: 401 });
    }
    // For any other error (network failure, etc.)
    return NextResponse.json({ error: 'Unable to verify your account right now. Please try again shortly.' }, { status: 502 });
  }

  const customer = { id: me.id, tier: me.pricing_tier || null };

  const parsed = CartCheckoutRequest.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid checkout request' }, { status: 400 });
  }

  // Every line is priced from the merged catalogue on the server, never from
  // anything the browser sent.
  const { products } = await getCatalogue({ fresh: true });
  const lines = parsed.data.items.map((item) => ({
    item,
    product: products.find((p) => p.id === item.productId) || null,
  }));

  const missing = lines.find((l) => !l.product);
  if (missing) {
    return NextResponse.json({ error: `Product not found: ${missing.item.productId}` }, { status: 404 });
  }

  // Out of stock (Robert, 30 November 2026): no stock and no supplier date cannot be bought; no stock with a date
  // only once the customer has ticked that they accept the wait. Checked here as well as in the cart.
  const blockedLine = lines.find(({ product }) => !canBuy(product));
  if (blockedLine) {
    return NextResponse.json(
      { error: `${blockedLine.product.name} is out of stock with no delivery date from the supplier, so it cannot be ordered. Remove it from your cart.` },
      { status: 400 }
    );
  }
  const accepted = new Set(parsed.data.acceptedOutOfStock || []);
  const unaccepted = lines.find(({ item, product }) => needsWaitConsent(product) && !accepted.has(item.productId));
  if (unaccepted) {
    return NextResponse.json(
      { error: `${unaccepted.product.name} is out of stock. Go back to your cart and tick the box to accept the wait before checking out.` },
      { status: 400 }
    );
  }
  const outOfStockNote = lines
    .filter(({ product }) => needsWaitConsent(product))
    .map(({ product }) => `${product.sku} due ${String(product.nextDelivery).slice(0, 10)}`)
    .join('; ')
    .slice(0, 480);

  // A Checkout Session's mode is either 'payment' or 'subscription', not a
  // mix, and subscriptions already have their own direct Subscribe flow
  // (app/api/checkout/route.js) -- the cart only ever holds one-time items.
  const subscriptionLine = lines.find((l) => l.product.type === 'subscription');
  if (subscriptionLine) {
    return NextResponse.json(
      {
        error: `${subscriptionLine.product.name} is a subscription and must be purchased on its own, not through the cart.`,
      },
      { status: 400 }
    );
  }

  const siteUrl = SITE_URL;
  const hasPhysicalItem = lines.some(({ product }) => product.type === 'hardware');

  // --- delivery -------------------------------------------------------------
  // Priced on the server from the catalogue's weights and sizes and the
  // Store -> Freight settings (never below the minimum charge). Every option
  // that is switched on goes to Stripe, cheapest first, and the customer
  // picks one there.
  let freightOptions = [];
  if (hasPhysicalItem) {
    if (!parsed.data.postcode) {
      return NextResponse.json({ error: 'Enter your delivery postcode in the cart first.' }, { status: 400 });
    }
    try {
      const quote = await quoteFreight({ lines, postcode: parsed.data.postcode });
      freightOptions = (quote.options || []).slice(0, 5);
    } catch (error) {
      console.error('Freight quote for checkout failed', error);
    }
    if (freightOptions.length === 0) {
      return NextResponse.json({ error: 'We could not price delivery just now. Please try again shortly.' }, { status: 502 });
    }
  }

  // --- discount code -------------------------------------------------------
  // Revalidated here even though the cart already checked it: the cart's
  // answer is minutes old, the code may have expired, hit its redemption
  // limit or been switched off since, and the cart contents may have changed
  // underneath it. The amount is recomputed from the subtotal we just built
  // out of verified prices for this customer.
  let discount = null;
  if (parsed.data.couponCode) {
    const subtotal = lines.reduce(
      (sum, { item, product }) => sum + unitPriceCents(product, customer) * item.quantity,
      0
    );
    try {
      const result = await validateCoupon({
        code: parsed.data.couponCode,
        subtotalCents: subtotal,
        customerId: customer?.id || null,
        clientIp: clientIpFromRequest(req),
      });
      if (result?.valid && result.discount_cents > 0) {
        discount = { code: result.code, label: result.label, cents: result.discount_cents };
      } else if (result?.reason) {
        // Stop rather than quietly charging full price. Someone who typed a
        // code expects it applied, and finding out afterwards on the receipt
        // is how a chargeback starts.
        return NextResponse.json({ error: result.reason }, { status: 400 });
      }
    } catch (err) {
      console.error('Coupon revalidation failed at checkout', err instanceof ApiError ? err.status : err);
      return NextResponse.json(
        { error: 'We could not apply that discount code just now. Please remove it or try again shortly.' },
        { status: 502 }
      );
    }
  }

  // A one-off Stripe coupon carrying the amount our own rules produced.
  // Stripe does the arithmetic on the session and shows the discount on the
  // receipt; it never holds the rule. Short-lived and single-use so an
  // abandoned checkout does not leave a live coupon lying in the account.
  let stripeCouponId = null;
  if (discount) {
    try {
      const created = await stripe.coupons.create({
        amount_off: discount.cents,
        currency: 'aud',
        duration: 'once',
        name: discount.label?.slice(0, 40) || discount.code,
        max_redemptions: 1,
        redeem_by: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
        metadata: { teracomCouponCode: discount.code },
      });
      stripeCouponId = created.id;
    } catch (err) {
      console.error('Could not create the Stripe coupon', err);
      return NextResponse.json(
        { error: 'We could not apply that discount code just now. Please remove it or try again shortly.' },
        { status: 502 }
      );
    }
  }

  // Stripe throwing here (bad/missing API key, network error, etc.) must
  // never reach the client as a body-less 500 -- Next's default error
  // handler for an uncaught route exception returns no JSON body, and the
  // client's res.json() call then fails with a confusing "Unexpected end
  // of JSON input" that hides the real problem.
  let session;
  try {
    session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lines.map(({ item, product }) => ({
        price_data: {
          currency: 'aud',
          product_data: {
            name: product.name,
            description: product.description,
            metadata: { sku: product.sku, productType: product.type },
          },
          // Only verified signed-in customers get this far: the tier price when
          // they have one, otherwise the member price.
          unit_amount: unitPriceCents(product, customer),
        },
        quantity: item.quantity,
      })),
      // Payment happens on our own page rather than on Stripe's. The
      // visitor stays on teracomsolutions.com.au, which matters when
      // someone is deciding whether to put a few thousand dollars on a
      // card -- and it removes the analytics blind spot the redirect
      // created, where every sale looked like it came from Stripe rather
      // than from whatever actually brought the customer in.
      ui_mode: 'embedded',
      return_url: `${siteUrl}/checkout/complete?session_id={CHECKOUT_SESSION_ID}`,
      // Deliberately NOT allow_promotion_codes. That field puts the codes in
      // Stripe's dashboard, where nothing else can reason about them -- not
      // the customer they were issued to, not a trade tier, not Teracom AI.
      // Our codes live in our own database and Stripe is handed only the
      // resulting amount. The two settings are mutually exclusive in any
      // case.
      ...(stripeCouponId ? { discounts: [{ coupon: stripeCouponId }] } : {}),
      // Card fraud (Robert, 2026-11-03; every payment from 2026-12-02): the buyer approves the payment with
      // their own bank (3D Secure). A stolen card then fails here, and if a fraud
      // chargeback still comes, the bank carries it rather than us.
      ...cardOptionsFor(
        lines.reduce((sum, { item, product }) => sum + unitPriceCents(product, customer) * item.quantity, 0) - (discount?.cents || 0)
      ),
      // An installer needs the job reference on the invoice, and a business
      // buyer needs its ABN on it -- chasing either afterwards is the most
      // tedious part of trade bookkeeping. Optional: a consumer buying one
      // camera has neither.
      custom_fields: [
        {
          key: 'purchase_order',
          label: { type: 'custom', custom: 'Purchase order or job reference' },
          type: 'text',
          optional: true,
          text: { maximum_length: 120 },
        },
      ],
      // Collects an ABN. Required on a tax invoice for sales of $1,000 or
      // more, and it is the buyer who suffers if it is missing.
      tax_id_collection: { enabled: true },
      billing_address_collection: 'required',
      // Flags this session for app/api/webhooks/stripe/route.js to itemize
      // via stripe.checkout.sessions.listLineItems at webhook time, rather
      // than trying to cram every cart line into session metadata (Stripe
      // caps each metadata value at 500 characters).
      metadata: {
        cartCheckout: 'true',
        // Everything the webhook needs to record the redemption without
        // recomputing the cart. A redemption is written only once Stripe
        // confirms payment -- a validated code that never becomes a sale
        // must not consume one, or a single-use code could be burned by
        // someone who merely opened the checkout page.
        ...(discount
          ? {
              couponCode: discount.code,
              couponDiscountCents: String(discount.cents),
              couponSubtotalCents: String(
                lines.reduce((sum, { item, product }) => sum + unitPriceCents(product, customer) * item.quantity, 0)
              ),
            }
          : {}),
        ...(customer?.id ? { teracomCustomerId: String(customer.id) } : {}),
        // Out-of-stock items the customer accepted the wait for, for the order email.
        ...(outOfStockNote ? { outOfStockAccepted: outOfStockNote } : {}),
        ...(hasPhysicalItem ? { freightPostcode: parsed.data.postcode } : {}),
      },
      ...(hasPhysicalItem
        ? {
            shipping_address_collection: { allowed_countries: ['AU'] },
            shipping_options: freightOptions.map((option) => ({
              shipping_rate_data: {
                type: 'fixed_amount',
                fixed_amount: { amount: option.cents, currency: 'aud' },
                display_name: String(option.label).slice(0, 100),
                metadata: { freightKey: option.key },
              },
            })),
          }
        : {}),
    });
  } catch (error) {
    console.error('Stripe cart checkout session creation failed', error);
    return NextResponse.json({ error: 'Unable to start checkout right now. Please try again shortly.' }, { status: 502 });
  }

  // The client secret, not a URL: the payment form mounts on our page.
  return NextResponse.json({ clientSecret: session.client_secret });
}
