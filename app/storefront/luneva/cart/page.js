'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/components/storefronts/luneva/cart-context';
import { formatPrice } from '@/lib/storefronts/luneva';

export default function CartPage() {
  const { lines, totalCents, updateQuantity, removeItem, hydrated } = useCart();

  if (!hydrated) return null;

  return (
    <main className="lv-cart-page lv-section">
      <div className="lv-container">
        <p className="lv-shop-back"><Link href="/shop">← Continue shopping</Link></p>
        <h1 className="lv-text-center">Your Bag</h1>

        {lines.length === 0 ? (
          <div className="lv-cart-empty lv-text-center">
            <p>Your bag is empty.</p>
            <Link href="/shop" className="lv-btn">SHOP THE BOTTLE</Link>
          </div>
        ) : (
          <>
            <div className="lv-cart-lines">
              {lines.map(({ product, quantity }) => (
                <div className="lv-cart-line" key={product.id}>
                  <div className="lv-cart-line-image">
                    <Image src={product.image} alt={product.name} fill style={{ objectFit: 'cover' }} />
                  </div>
                  <div className="lv-cart-line-info">
                    <p className="lv-cart-line-name">{product.name}</p>
                    <p className="lv-cart-line-price">{formatPrice(product.priceCents)}</p>
                  </div>
                  <div className="lv-cart-qty-control">
                    <button type="button" onClick={() => updateQuantity(product.id, quantity - 1)} aria-label="Decrease quantity">−</button>
                    <span>{quantity}</span>
                    <button type="button" onClick={() => updateQuantity(product.id, quantity + 1)} aria-label="Increase quantity">+</button>
                  </div>
                  <p className="lv-cart-line-total">{formatPrice(product.priceCents * quantity)}</p>
                  <button type="button" className="lv-cart-line-remove" onClick={() => removeItem(product.id)} aria-label="Remove item">✕</button>
                </div>
              ))}
            </div>

            <div className="lv-cart-summary">
              <div className="lv-cart-summary-row">
                <span>Subtotal</span>
                <span className="lv-price">{formatPrice(totalCents)}</span>
              </div>
              <p className="lv-cart-summary-note">Shipping and taxes calculated at checkout.</p>
              <Link href="/checkout" className="lv-btn lv-cart-checkout-btn">PROCEED TO CHECKOUT</Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
