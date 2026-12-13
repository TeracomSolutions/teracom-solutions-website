'use client';

import { useEffect } from 'react';
import { useCart } from './cart-context';

// Empties the bag once a payment is confirmed.
export default function ClearBag() {
  const { clearCart, hydrated } = useCart();
  useEffect(() => {
    if (hydrated) clearCart();
  }, [hydrated, clearCart]);
  return null;
}
