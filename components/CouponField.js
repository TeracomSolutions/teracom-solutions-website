'use client';

import { useEffect, useRef, useState } from 'react';
import { Tag, X } from 'lucide-react';

import { useCart } from '@/lib/cart-context';

// The discount code box in the cart.
//
// What it shows is a preview. The checkout route revalidates the code and
// recomputes the amount from the catalogue before anything is charged, so a
// code that expires between here and payment is caught there rather than
// quietly honoured.

// How long the cart must sit still before a code is priced again, so a run of quantity clicks asks once.
const RECHECK_DELAY_MS = 1500;

function askCoupon(code, lines) {
  return fetch('/api/cart/coupon', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
    }),
  });
}

export default function CouponField({ subtotalCents, onApplied }) {
  const { lines, coupon, applyCoupon, clearCoupon } = useCart();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [unchecked, setUnchecked] = useState(false);
  // Checks made here by themselves count towards the same limit as codes the customer types, so an
  // answer already given for a code and cart total is used again, and a limit reached is waited out.
  const answers = useRef(new Map());
  const waitUntil = useRef(0);

  // A code is worth what this cart earns, not what the cart it was typed into earned.
  useEffect(() => {
    if (!coupon) return undefined;
    if (coupon.subtotalCents === subtotalCents) {
      answers.current.set(`${coupon.code} ${subtotalCents}`, coupon);
      return undefined;
    }
    const known = answers.current.get(`${coupon.code} ${subtotalCents}`);
    if (known) {
      applyCoupon(known);
      return undefined;
    }
    let current = true;
    const timer = setTimeout(async () => {
      if (Date.now() < waitUntil.current) {
        setUnchecked(true);
        return;
      }
      setUnchecked(false);
      const res = await askCoupon(coupon.code, lines).catch(() => null);
      if (res?.status === 429) waitUntil.current = Date.now() + (Number(res.headers.get('Retry-After')) || 0) * 1000;
      const data = res?.ok ? await res.json().catch(() => null) : null;
      if (!current) return;
      if (data?.valid) {
        applyCoupon({ code: data.code, label: data.label, discountCents: data.discount_cents, subtotalCents });
      } else if (data) {
        setError(`${coupon.code} was removed. ${data.reason || 'It is not valid for this cart.'}`);
        clearCoupon();
      } else {
        // Our check failed, not the code: keep it, and checkout works it out.
        setUnchecked(true);
      }
    }, RECHECK_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [coupon, subtotalCents, lines, applyCoupon, clearCoupon]);

  async function handleApply(event) {
    event.preventDefault();
    setError('');
    const entered = code.trim();
    if (!entered) return;

    setStatus('checking');
    try {
      const res = await askCoupon(entered, lines);
      const data = await res.json().catch(() => ({}));

      if (!data.valid) {
        setError(data.reason || 'That code is not valid.');
        setStatus('idle');
        return;
      }

      applyCoupon({ code: data.code, label: data.label, discountCents: data.discount_cents, subtotalCents });
      onApplied?.(data);
      setCode('');
      setStatus('idle');
    } catch {
      setError('We could not check that code just now. Please try again in a moment.');
      setStatus('idle');
    }
  }

  if (coupon) {
    return (
      <div className="coupon-applied">
        <Tag size={16} strokeWidth={1.9} aria-hidden="true" focusable="false" />
        <span className="coupon-applied-text">
          <strong>{coupon.code}</strong>{' '}
          {coupon.subtotalCents === subtotalCents
            ? `applied — ${coupon.label}`
            : unchecked
              ? 'could not be checked just now. It is checked again at checkout.'
              : 'is being worked out for this cart…'}
        </span>
        <button
          type="button"
          className="coupon-remove"
          onClick={clearCoupon}
          aria-label={`Remove discount code ${coupon.code}`}
        >
          <X size={15} strokeWidth={2.2} aria-hidden="true" focusable="false" />
        </button>
      </div>
    );
  }

  return (
    <form className="coupon-form" onSubmit={handleApply}>
      <label htmlFor="coupon-code">Discount code</label>
      <div className="coupon-row">
        <input
          id="coupon-code"
          name="coupon-code"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck="false"
          placeholder="Enter code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button
          type="submit"
          className="btn btn-secondary coupon-apply"
          disabled={status === 'checking' || !code.trim()}
        >
          {status === 'checking' ? 'Checking…' : 'Apply'}
        </button>
      </div>
      {error && (
        <p className="coupon-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
