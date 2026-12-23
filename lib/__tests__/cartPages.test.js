// The cart as the visitor meets it: the real cart provider with the real pages' components.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';

import { cartState } from '../cartState.js';
import { fakeBrowser, render, until } from './helpers/renderComponent.mjs';

const CART = 'teracom-cart-v1';
const COUPON = 'teracom-cart-coupon-v1';
const CAMERA = { id: 'cat-1', sku: 'CAT-1', name: 'Test camera', type: 'hardware', category: 'CCTV', priceCents: 10000, tierPricesCents: { member: 10000 }, stock: 5 };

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

const VIEWS = [['CartView', { isMember: true, customer: { id: 'c1', tier: null } }], ['CheckoutEmbed', {}]];

for (const [name, props] of VIEWS) {
  test(`${name}: a cart is never called empty while its products are still loading`, async () => {
    let answer;
    page({ items: [{ productId: 'cat-1', quantity: 1 }], products: () => new Promise((resolve) => { answer = resolve; }) });
    const view = await inCart(name, props);
    await until(() => answer && /Loading your cart/.test(view.text()));
    assert.match(view.text(), /Loading your cart/);
    assert.doesNotMatch(view.text(), /cart is empty/);
    assert.ok(answer);
    answer(json({ products: [CAMERA] }));
    await until(() => !/Loading your cart/.test(view.text()));
    assert.doesNotMatch(view.text(), /Loading your cart|cart is empty/);
    view.unmount();
  });

  for (const [when, products] of [
    ['the product list cannot be loaded', async () => json({}, 500)],
    ['the request fails', async () => { throw new Error('offline'); }],
    ['only the built-in list came back', async () => json({ products: [], source: 'static' })],
  ]) {
    test(`${name}: a cart is not called empty when ${when}`, async () => {
      page({ items: [{ productId: 'cat-1', quantity: 1 }], products });
      const view = await inCart(name, props);
      await until(() => /could not load your cart/.test(view.text()));
      assert.match(view.text(), /could not load your cart/);
      assert.doesNotMatch(view.text(), /cart is empty/);
      view.unmount();
    });
  }

  test(`${name}: an empty cart still says so`, async () => {
    page();
    const view = await inCart(name, props);
    await until(() => /Your cart is empty/.test(view.text()));
    assert.match(view.text(), /Your cart is empty/);
    view.unmount();
  });
}

test('a cart is ready only when every item in it can be shown', () => {
  const line = { productId: 'a', quantity: 1 };
  const at = (over) => cartState({ hydrated: true, items: [line, { productId: 'b', quantity: 1 }], lines: [line], catalogue: 'ready', ...over });
  assert.equal(at({ catalogue: 'loading' }), 'loading');
  assert.equal(at({ catalogue: 'failed' }), 'unavailable');
  assert.equal(at({}), 'ready', 'a product no longer sold is left out, as before');
  assert.equal(at({ lines: [] }), 'empty');
  assert.equal(at({ hydrated: false, items: [], lines: [] }), 'loading');
  assert.equal(at({ items: [line], catalogue: 'loading' }), 'ready', 'nothing is waiting on the list');
});

const TEN = { code: 'TEN', label: '10% off', discountCents: 2000, subtotalCents: 20000 };
const ONE = [{ productId: 'cat-1', quantity: 1 }];
const MEMBER = { isMember: true, customer: { id: 'c1', tier: null } };

test('a discount worked out for a bigger cart is not shown, and is worked out again', async () => {
  let answer;
  const { store, calls } = page({ items: ONE, coupon: TEN, couponReply: () => new Promise((resolve) => { answer = resolve; }) });
  const view = await inCart('CartView', MEMBER);
  await until(() => answer);
  assert.doesNotMatch(view.text(), /20\.00/, 'the old $20.00 discount is not shown');
  assert.ok(answer, 'the code was checked again');
  assert.deepEqual(calls.find((c) => c.url === '/api/cart/coupon').body, { code: 'TEN', items: ONE });
  answer(json({ valid: true, code: 'TEN', label: '10% off', discount_cents: 1000 }));
  await until(() => /−\$10\.00/.test(view.text()));
  assert.match(view.text(), /−\$10\.00/);
  await until(() => JSON.parse(store.get(COUPON)).discountCents === 1000);
  assert.deepEqual(JSON.parse(store.get(COUPON)), { ...TEN, discountCents: 1000, subtotalCents: 10000 });
  assert.equal(calls.filter((c) => c.url === '/api/cart/coupon').length, 1);
  view.unmount();
});

test('a code the smaller cart no longer earns is taken off, with the reason', async () => {
  const { store } = page({ items: ONE, coupon: TEN, couponReply: async () => json({ valid: false, reason: 'Spend $150 to use this code.' }) });
  const view = await inCart('CartView', MEMBER);
  await until(() => /Spend \$150/.test(view.text()));
  assert.match(view.text(), /TEN was removed\. Spend \$150 to use this code\./);
  await until(() => !store.has(COUPON));
  assert.equal(store.has(COUPON), false);
  view.unmount();
});

for (const status of [400, 429, 502]) {
  test(`a code that cannot be checked just now (${status}) is kept, with no amount shown`, async () => {
    const { store } = page({ items: ONE, coupon: TEN, couponReply: async () => json({ valid: false, reason: 'x' }, status) });
    const view = await inCart('CartView', MEMBER);
    await until(() => /checked again at checkout/.test(view.text()));
    assert.match(view.text(), /checked again at checkout/);
    assert.doesNotMatch(view.text(), /−\$/);
    assert.equal(JSON.parse(store.get(COUPON)).code, 'TEN');
    view.unmount();
  });
}

test('a discount already worked out for this cart is shown and not asked for again', async () => {
  const { calls } = page({ items: [{ productId: 'cat-1', quantity: 2 }], coupon: TEN });
  const view = await inCart('CartView', MEMBER);
  await until(() => /−\$20\.00/.test(view.text()));
  await until(() => false, 1200);
  assert.match(view.text(), /−\$20\.00/);
  assert.equal(calls.some((c) => c.url === '/api/cart/coupon'), false);
  view.unmount();
});
