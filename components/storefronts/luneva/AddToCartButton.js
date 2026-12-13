'use client';

import { useState } from 'react';
import { useCart } from './cart-context';

export default function AddToCartButton({ productId, label = 'ADD TO BAG' }) {
  const { items, addItem, updateQuantity } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const inCart = items.find((i) => i.productId === productId);

  function handleAdd() {
    addItem(productId, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
  }

  if (inCart) {
    return (
      <div className="lv-cart-qty-control">
        <button type="button" onClick={() => updateQuantity(productId, inCart.quantity - 1)} aria-label="Decrease quantity">
          −
        </button>
        <span>{inCart.quantity} in bag</span>
        <button type="button" onClick={() => updateQuantity(productId, inCart.quantity + 1)} aria-label="Increase quantity">
          +
        </button>
      </div>
    );
  }

  return (
    <button type="button" className="lv-btn" onClick={handleAdd}>
      {justAdded ? 'ADDED ✓' : label}
    </button>
  );
}
