'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';

import { useCart } from './cart-context';
import { formatPrice } from '@/lib/storefronts/luneva';
import { getStripe } from '@/lib/stripeClient';
import PaymentBadges from './PaymentBadges';

// Checkout through the shared Stripe embedded flow, on LUNÉVA's own Stripe account: the keys come from
// the LUNÉVA Coolify application only. Until they are set the page says payment is not connected and
// takes nothing (the old site showed a pretend order confirmation instead).
export default function LunevaCheckout() {
  const { lines, totalCents, hydrated } = useCart();
  const [error, setError] = useState('');
  const stripePromise = getStripe();

  const fetchClientSecret = useCallback(async () => {
    const res = await fetch('/api/storefront/luneva/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.clientSecret) {
      const message = data.error || 'We could not start checkout just now.';
      setError(message);
      throw new Error(message);
    }
    return data.clientSecret;
  }, [lines]);

  if (!hydrated) return null;

  if (lines.length === 0) {
    return (
      <main className="lv-checkout-page lv-section">
        <div className="lv-container lv-text-center">
          <h1>Checkout</h1>
          <p>Your bag is empty.</p>
          <Link href="/shop" className="lv-btn">SHOP THE BOTTLE</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="lv-checkout-page lv-section">
      <div className="lv-container">
        <p className="lv-shop-back"><Link href="/cart">← Back to bag</Link></p>
      </div>
      <div className="lv-container lv-checkout-grid">
        <div className="lv-checkout-form">
          <h2>Payment</h2>
          <PaymentBadges />
          {!stripePromise ? (
            <p className="lv-checkout-payment-note" role="alert">
              Card payment is not connected yet, so orders cannot be placed online. Nothing has been charged.
            </p>
          ) : error ? (
            <p className="lv-checkout-payment-note" role="alert">{error} Your bag has not been changed.</p>
          ) : (
            <div id="checkout">
              <EmbeddedCheckoutProvider stripe={stripePromise} options={{ fetchClientSecret }}>
                <EmbeddedCheckout />
              </EmbeddedCheckoutProvider>
            </div>
          )}
          <p className="lv-checkout-gst-note">All prices shown include GST. A tax invoice will be issued with your order confirmation.</p>
        </div>

        <div className="lv-checkout-summary">
          <h2>Order summary</h2>
          {lines.map(({ product, quantity }) => (
            <div className="lv-checkout-summary-line" key={product.id}>
              <div className="lv-checkout-summary-image">
                <Image src={product.image} alt={product.name} fill style={{ objectFit: 'cover' }} />
                <span className="lv-checkout-summary-qty">{quantity}</span>
              </div>
              <span className="lv-checkout-summary-name">{product.name}</span>
              <span>{formatPrice(product.priceCents * quantity)}</span>
            </div>
          ))}
          <div className="lv-checkout-summary-row">
            <span>Subtotal (incl. GST)</span>
            <span>{formatPrice(totalCents)}</span>
          </div>
          <div className="lv-checkout-summary-row">
            <span>Shipping</span>
            <span>Free</span>
          </div>
          <div className="lv-checkout-summary-row lv-checkout-summary-total">
            <span>Total (incl. GST)</span>
            <span>{formatPrice(totalCents)}</span>
          </div>
        </div>
      </div>
    </main>
  );
}
