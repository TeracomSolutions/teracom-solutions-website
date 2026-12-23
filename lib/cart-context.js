'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SNAPSHOT_DELAY_MS, snapshotItems, snapshotKey } from '@/lib/cartSnapshot';
import { cartState } from '@/lib/cartState';
import { findProduct as findStaticProduct } from '@/lib/products';
import { STOREFRONT } from '@/lib/storefront';

const CartContext = createContext(null);
const STORAGE_KEY = 'teracom-cart-v1';
// Separate key from the items: clearing a cart should drop the code with it,
// but an item change must not silently drop a code the customer applied.
const COUPON_KEY = 'teracom-cart-coupon-v1';

/** The saved cart as text; undefined when the browser will not let it be read. */
function rawStoredCart() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return undefined;
  }
}

function readStoredCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredCoupon() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COUPON_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    // The stored discount is a display hint only -- the checkout route
    // recomputes it from the catalogue before charging anything, so a stale
    // or hand-edited value here cannot become a real discount.
    return parsed && typeof parsed.code === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [coupon, setCoupon] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const [products, setProducts] = useState([]);
  // 'loading', 'ready' or 'failed': whether an item with no product is still coming or could not be loaded.
  const [catalogue, setCatalogue] = useState(STOREFRONT ? 'ready' : 'loading');

  // The saved cart as this tab last read or wrote it. When it differs, another tab has changed the cart
  // (it may have paid for it), so that cart is taken up before this tab changes or saves its own copy.
  const lastSaved = useRef(undefined);
  const takeUpSaved = useCallback(() => {
    if (lastSaved.current === undefined) return;
    const raw = rawStoredCart();
    if (raw === undefined || raw === lastSaved.current) return;
    lastSaved.current = raw;
    setItems(readStoredCart());
  }, []);

  useEffect(() => {
    window.addEventListener('storage', takeUpSaved);
    return () => window.removeEventListener('storage', takeUpSaved);
  }, [takeUpSaved]);

  // Cart starts empty during SSR/first paint, then hydrates from
  // localStorage client-side -- avoids a server/client markup mismatch.
  useEffect(() => {
    lastSaved.current = rawStoredCart();
    setItems(readStoredCart());
    setCoupon(readStoredCoupon());
    setHydrated(true);
  }, []);

  // The merged catalogue (built-in list plus admin catalogue) for resolving
  // cart lines; until it arrives, or if it fails, the built-in list is used.
  useEffect(() => {
    // A storefront copy (Luneva) has its own bag; Teracom's catalogue and cart API are not there.
    if (STOREFRONT) return;
    const fetchProducts = async () => {
      try {
        const response = await fetch('/api/store/products');
        if (!response.ok) {
          setCatalogue('failed');
          return;
        }
        const data = await response.json();
        setProducts(Array.isArray(data?.products) ? data.products : []);
        // 'static' is the built-in list alone, sent when the server could not reach the catalogue.
        setCatalogue(data?.source === 'static' ? 'failed' : 'ready');
      } catch (error) {
        // If fetch fails, keep the default products
        console.error('Failed to fetch products:', error);
        setCatalogue('failed');
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const raw = JSON.stringify(items);
      window.localStorage.setItem(STORAGE_KEY, raw);
      lastSaved.current = raw;
    } catch {
      // Private browsing / quota exceeded -- cart still works for this page load.
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (coupon) window.localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      else window.localStorage.removeItem(COUPON_KEY);
    } catch {
      // As above -- the code still applies for this page load.
    }
  }, [coupon, hydrated]);

  const addItem = useCallback((productId, quantity = 1) => {
    takeUpSaved();
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i
        );
      }
      return [...prev, { productId, quantity: Math.min(20, quantity) }];
    });
  }, [takeUpSaved]);

  const updateQuantity = useCallback((productId, quantity) => {
    takeUpSaved();
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((i) => i.productId !== productId);
      return prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(20, quantity) } : i));
    });
  }, [takeUpSaved]);

  const removeItem = useCallback((productId) => {
    takeUpSaved();
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, [takeUpSaved]);

  const applyCoupon = useCallback((applied) => setCoupon(applied), []);
  const clearCoupon = useCallback(() => setCoupon(null), []);

  const clearCart = useCallback(() => {
    setItems([]);
    // A code applied to an order that no longer exists is not a discount, it
    // is a confusing line item on the next one.
    setCoupon(null);
  }, []);

  const findProduct = useCallback((id) => {
    // First check if we have fetched products
    if (products.length > 0) {
      const wanted = String(id || '').toLowerCase();
      const product = products.find((p) => p.id === id) || products.find((p) => p.sku && p.sku.toLowerCase() === wanted);
      if (product) return product;
    }

    // Fall back to static products
    return findStaticProduct(id);
  }, [products]);

  // A signed-in customer's cart is saved for Sales > Carts a moment after it changes (the server saves
  // nothing for a visitor who is not signed in, or while cart saving is off).
  const lastSent = useRef(null);
  useEffect(() => {
    if (!hydrated || STOREFRONT) return undefined;
    const snapshot = snapshotItems(items.map((i) => ({ ...i, product: findProduct(i.productId) })));
    const key = snapshotKey(snapshot);
    if (key === lastSent.current) return undefined;
    const timer = setTimeout(() => {
      lastSent.current = key;
      fetch('/api/cart/snapshot', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: snapshot }),
        keepalive: true,
      }).catch(() => {});
    }, SNAPSHOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [items, hydrated, findProduct]);

  const value = useMemo(() => {
    const lines = items
      .map((i) => ({ ...i, product: findProduct(i.productId) }))
      .filter((line) => line.product);
    const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0);
    // Note: totalCents is for display purposes only (guests), not charged
    const totalCents = lines.reduce((sum, line) => sum + line.quantity * line.product.priceCents, 0);
    return {
      items, lines, totalItems, totalCents, coupon, hydrated,
      state: cartState({ hydrated, items, lines, catalogue }),
      addItem, updateQuantity, removeItem, clearCart, applyCoupon, clearCoupon, products, findProduct,
    };
  }, [items, coupon, hydrated, catalogue, addItem, updateQuantity, removeItem, clearCart, applyCoupon, clearCoupon, products, findProduct]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
