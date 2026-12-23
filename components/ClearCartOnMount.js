'use client';

import { useEffect } from 'react';
import { useCart } from '@/lib/cart-context';

const CLEARED_KEY = 'teracom-cart-cleared-v1';
const REMEMBERED = 20;

function clearedSessions() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CLEARED_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// Rendered on the page after a paid cart order, with its checkout session id. The cart is emptied once
// for each order, so opening the page again keeps what was added since. A purchase with no session id
// here did not come from the cart, and leaves it alone.
export default function ClearCartOnMount({ sessionId }) {
  const { clearCart, hydrated } = useCart();

  // Only once the saved cart has been read: the provider reads it after this first runs, and would
  // put the paid items straight back.
  useEffect(() => {
    if (!hydrated || !sessionId) return;
    const cleared = clearedSessions();
    if (cleared.includes(sessionId)) return;
    clearCart();
    try {
      window.localStorage.setItem(CLEARED_KEY, JSON.stringify([...cleared, sessionId].slice(-REMEMBERED)));
    } catch {
      // Storage is blocked or full: the cart is emptied on every load, because paying twice for the
      // same items is worse than adding a new one again.
    }
  }, [hydrated, clearCart, sessionId]);

  return null;
}
