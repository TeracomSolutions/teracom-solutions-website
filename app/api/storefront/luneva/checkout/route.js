import { NextResponse } from 'next/server';
import { z } from 'zod';

import { STOREFRONT } from '@/lib/storefront';
import { MAX_QUANTITY, priceCart } from '@/lib/storefronts/luneva';
import { stripe } from '@/lib/stripe';
import { SITE_URL } from '@/lib/config';
import { checkSharedRateLimit, clientIpFromRequest, rateLimitResponse } from '@/lib/rateLimit';

// Starts a Stripe embedded checkout for the LUNÉVA shop (13 December 2026). The secret key is the one
// in the LUNÉVA Coolify application (STRIPE_SECRET_KEY): LUNÉVA's own Stripe account, never Teracom's.
// Every line is priced here from lib/storefronts/luneva.js; the browser sends only ids and quantities.

const MAX_ATTEMPTS = Number(process.env.CHECKOUT_RATE_LIMIT_MAX_ATTEMPTS) || 10;
const WINDOW_MS = (Number(process.env.CHECKOUT_RATE_LIMIT_WINDOW_SECONDS) || 60) * 1000;

const Request = z.object({
  items: z.array(z.object({ productId: z.string().max(100), quantity: z.number().int().positive().max(MAX_QUANTITY) })).min(1).max(20),
});

export async function POST(req) {
  if (STOREFRONT !== 'luneva') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: 'Card payment is not connected yet.' }, { status: 503 });
  }
  const limit = await checkSharedRateLimit(`luneva-checkout:${clientIpFromRequest(req)}`, { maxAttempts: MAX_ATTEMPTS, windowMs: WINDOW_MS });
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds, 'Too many checkout attempts. Please try again shortly.');

  const parsed = Request.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Your bag could not be read. Please try again.' }, { status: 400 });
  const priced = priceCart(parsed.data.items);
  if (priced.error) return NextResponse.json({ error: priced.error }, { status: 400 });

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      ui_mode: 'embedded',
      line_items: priced.lines.map(({ product, quantity }) => ({
        price_data: {
          currency: 'aud',
          product_data: { name: product.name, description: product.description, metadata: { sku: product.sku } },
          unit_amount: product.priceCents,
        },
        quantity,
      })),
      shipping_address_collection: { allowed_countries: ['AU'] },
      metadata: { storefront: 'luneva' },
      return_url: `${SITE_URL}/checkout/complete?session_id={CHECKOUT_SESSION_ID}`,
    });
    return NextResponse.json({ clientSecret: session.client_secret });
  } catch (error) {
    console.error('LUNÉVA checkout could not start', error?.message || error);
    return NextResponse.json({ error: 'We could not start checkout just now.' }, { status: 502 });
  }
}
