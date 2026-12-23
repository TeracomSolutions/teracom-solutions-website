// The cart as the visitor meets it: the real cart provider with the real pages' components.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';

import { fakeBrowser, render, until } from './helpers/renderComponent.mjs';

const CART = 'teracom-cart-v1';
const COUPON = 'teracom-cart-coupon-v1';
const CAMERA = { id: 'cat-1', sku: 'CAT-1', name: 'Test camera', type: 'hardware', category: 'CCTV', priceCents: 10000, stock: 5 };

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

function page({ items = [], coupon = null, products = async () => json({ products: [CAMERA] }), couponReply } = {}) {
  const calls = [];
  const storage = { [CART]: JSON.stringify(items) };
  if (coupon) storage[COUPON] = JSON.stringify(coupon);
  const store = fakeBrowser({
    storage,
    fetch: async (url, options = {}) => {
      calls.push({ url: String(url), body: options.body ? JSON.parse(options.body) : null });
      if (url === '/api/store/products') return products();
      if (url === '/api/cart/coupon') return couponReply(JSON.parse(options.body));
      return json({});
    },
  });
  return { store, calls };
}

async function inCart(name, props) {
  const { CartProvider } = await import('@/lib/cart-context');
  const { default: Component } = await import(`@/components/${name}`);
  return render(h(CartProvider, null, h(Component, props)));
}

test('the page after a paid order empties the cart and drops the discount code', async () => {
  const { store } = page({ items: [{ productId: 'cat-1', quantity: 2 }], coupon: { code: 'TEN', label: '10% off', discountCents: 2000 } });
  const view = await inCart('ClearCartOnMount');
  await until(() => store.get(CART) === '[]' && !store.has(COUPON));
  assert.deepEqual(JSON.parse(store.get(CART)), []);
  assert.equal(store.has(COUPON), false);
  view.unmount();
});
