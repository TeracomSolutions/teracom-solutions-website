'use client';

import Link from 'next/link';
import { useCart } from './cart-context';
import { formatPrice } from '@/lib/storefronts/luneva';

export default function CartStatusBar() {
  const { totalItems, totalCents, hydrated } = useCart();

  if (!hydrated || totalItems === 0) return null;

  return (
    <div className="lv-cart-status-bar">
      <span>{totalItems} {totalItems === 1 ? 'item' : 'items'} in your bag · {formatPrice(totalCents)}</span>
      <Link href="/checkout" className="lv-btn lv-cart-status-btn">PROCEED TO CHECKOUT</Link>
    </div>
  );
}
