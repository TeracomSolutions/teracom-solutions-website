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

function page({ items = [], coupon = null, saved = {}, products = async () => json({ products: [CAMERA] }), couponReply } = {}) {
  const calls = [];
  const storage = { ...saved, [CART]: JSON.stringify(items) };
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
  const view = await inCart('ClearCartOnMount', { sessionId: 'cs_test_1' });
  await until(() => store.get(CART) === '[]' && !store.has(COUPON));
  assert.deepEqual(JSON.parse(store.get(CART)), []);
  assert.equal(store.has(COUPON), false);
  view.unmount();
});

// Opens the paid page for `sessionId` in a browser that already holds `saved` and this cart.
async function openPaidPage(sessionId, { saved, items }) {
  const { store } = page({ items, saved });
  const view = await inCart('ClearCartOnMount', { sessionId });
  await until(() => store.get(CART) === '[]', 500);
  view.unmount();
  return { cart: JSON.parse(store.get(CART)), saved: Object.fromEntries(store) };
}

test('reloading the page of a paid order keeps what was added since, and the next paid order empties it', async () => {
  const items = [{ productId: 'cat-1', quantity: 2 }];
  const first = await openPaidPage('cs_test_1', { items });
  assert.deepEqual(first.cart, []);
  const reload = await openPaidPage('cs_test_1', { items, saved: first.saved });
  assert.deepEqual(reload.cart, items);
  const second = await openPaidPage('cs_test_2', { items, saved: reload.saved });
  assert.deepEqual(second.cart, []);
  const olderAgain = await openPaidPage('cs_test_1', { items, saved: second.saved });
  assert.deepEqual(olderAgain.cart, items, 'an earlier order is still remembered');
});

// Two tabs of one browser: two cart providers on one saved cart. `told` is whether the browser's
// "storage" event reaches the other tab (it does not while a tab is asleep).
async function twoTabs({ told, items }) {
  const { store } = page({ items });
  const listeners = new Set();
  const before = [globalThis.addEventListener, globalThis.removeEventListener];
  globalThis.addEventListener = (name, handler) => { if (name === 'storage') listeners.add(handler); };
  globalThis.removeEventListener = (_name, handler) => listeners.delete(handler);
  let writes = 0;
  const { setItem } = globalThis.localStorage;
  globalThis.localStorage.setItem = (key, value) => {
    const changed = store.get(key) !== String(value);
    setItem(key, value);
    if (!changed) return;
    writes += 1;
    if (told) setTimeout(() => { for (const handler of [...listeners]) handler({ key, newValue: value }); }, 0);
  };
  const { CartProvider, useCart } = await import('@/lib/cart-context');
  const { default: ClearCartOnMount } = await import('@/components/ClearCartOnMount');
  const open = async (child) => {
    const tab = {};
    function Hold() { tab.cart = useCart(); return null; }
    const view = await render(h(CartProvider, null, h(Hold), child));
    await until(() => tab.cart?.hydrated);
    return Object.assign(tab, view);
  };
  const tabs = [await open(null)];
  return {
    tabA: tabs[0],
    pay: async () => {
      tabs.push(await open(h(ClearCartOnMount, { sessionId: 'cs_two_tabs' })));
      await until(() => store.get(CART) === '[]');
      assert.equal(store.get(CART), '[]', 'the paid cart is emptied');
    },
    open: async () => { tabs.push(await open(null)); return tabs.at(-1); },
    saved: () => JSON.parse(store.get(CART)).map((i) => [i.productId, i.quantity]),
    writes: () => writes,
    close: () => {
      for (const tab of tabs) tab.unmount();
      [globalThis.addEventListener, globalThis.removeEventListener] = before;
    },
  };
}
const PAID = [{ productId: 'paid', quantity: 2 }];

for (const told of [true, false]) {
  const when = told ? '' : ' (the other tab was asleep)';
  test(`paid in one tab: adding an item in the other saves only that item${when}`, async () => {
    const browser = await twoTabs({ told, items: PAID });
    await browser.pay();
    browser.tabA.cart.addItem('new-1');
    browser.tabA.cart.addItem('new-2', 3);
    await until(() => browser.saved().length >= 2);
    await until(() => false, 100);
    assert.deepEqual(browser.saved(), [['new-1', 1], ['new-2', 3]]);
    assert.deepEqual(browser.tabA.cart.items.map((i) => i.productId), ['new-1', 'new-2']);
    const reload = await browser.open();
    assert.deepEqual(reload.cart.items.map((i) => i.productId), ['new-1', 'new-2'], 'still there after a reload');
    browser.close();
  });
}

test('paid in one tab: changing or removing the paid item in the other does not bring it back', async () => {
  const browser = await twoTabs({ told: false, items: [...PAID, { productId: 'paid-2', quantity: 1 }] });
  await browser.pay();
  browser.tabA.cart.updateQuantity('paid', 5);
  browser.tabA.cart.removeItem('paid-2');
  await until(() => false, 200);
  assert.deepEqual(browser.saved(), []);
  browser.close();
});

test('paid in one tab: the other tab empties by itself, and the tabs do not keep answering each other', async () => {
  const browser = await twoTabs({ told: true, items: PAID });
  assert.equal(browser.tabA.cart.items.length, 1);
  await browser.pay();
  await until(() => browser.tabA.cart.items.length === 0);
  assert.deepEqual(browser.tabA.cart.items, []);
  await until(() => false, 200);
  const before = browser.writes();
  await until(() => false, 200);
  assert.equal(browser.writes(), before);
  browser.close();
});

test('a purchase that did not come from the cart leaves the cart alone', async () => {
  const items = [{ productId: 'cat-1', quantity: 2 }];
  assert.deepEqual((await openPaidPage(undefined, { items })).cart, items);
});

test('a paid order still empties the cart when the browser will not remember it', async () => {
  for (const blocked of ['getItem', 'setItem']) {
    const { store } = page({ items: [{ productId: 'cat-1', quantity: 2 }] });
    const real = globalThis.localStorage[blocked];
    globalThis.localStorage[blocked] = (key, value) => {
      if (key !== CART && key !== COUPON) throw new Error('blocked');
      return real(key, value);
    };
    const view = await inCart('ClearCartOnMount', { sessionId: 'cs_test_1' });
    await until(() => store.get(CART) === '[]');
    assert.equal(store.get(CART), '[]', blocked);
    view.unmount();
  }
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
  await until(() => false, 2000);
  assert.match(view.text(), /−\$20\.00/);
  assert.equal(calls.some((c) => c.url === '/api/cart/coupon'), false);
  view.unmount();
});

// The cart page with a coupon that takes 10% off, and a way to change the quantity as the visitor does.
async function cartWithTen(couponReply) {
  const { calls } = page({ items: ONE, coupon: { ...TEN, discountCents: 1000, subtotalCents: 10000 }, couponReply });
  const { CartProvider, useCart } = await import('@/lib/cart-context');
  const { default: CartView } = await import('@/components/CartView');
  let cart;
  function Hold() { cart = useCart(); return null; }
  const view = await render(h(CartProvider, null, h(CartView, MEMBER), h(Hold)));
  await until(() => /−\$10\.00/.test(view.text()));
  return { view, setQuantity: (n) => cart.updateQuantity('cat-1', n), asked: () => calls.filter((c) => c.url === '/api/cart/coupon').map((c) => c.body.items[0].quantity) };
}

const tenPercent = async ({ items }) => json({ valid: true, code: 'TEN', label: '10% off', discount_cents: items[0].quantity * 1000 });

test('going back to a cart already checked does not ask about the code again', async () => {
  const { view, setQuantity, asked } = await cartWithTen(tenPercent);
  for (const [quantity, discount] of [[2, /−\$20\.00/], [1, /−\$10\.00/], [2, /−\$20\.00/], [1, /−\$10\.00/]]) {
    setQuantity(quantity);
    await until(() => discount.test(view.text()), 4000);
    assert.match(view.text(), discount);
  }
  await until(() => false, 2000);
  assert.deepEqual(asked(), [2]);
  view.unmount();
});

test('a run of quantity changes about a second apart asks once', async () => {
  const { view, setQuantity, asked } = await cartWithTen(tenPercent);
  for (const quantity of [2, 3, 4]) {
    setQuantity(quantity);
    await until(() => false, 1000);
  }
  await until(() => /−\$40\.00/.test(view.text()), 4000);
  assert.match(view.text(), /−\$40\.00/);
  assert.deepEqual(asked(), [4]);
  view.unmount();
});

test('when the limit is reached, the cart waits as long as it was told before asking by itself again', async () => {
  const { view, setQuantity, asked } = await cartWithTen(async () => new Response('{}', { status: 429, headers: { 'Retry-After': '600' } }));
  setQuantity(2);
  await until(() => /checked again at checkout/.test(view.text()), 4000);
  setQuantity(3);
  await until(() => false, 2000);
  assert.match(view.text(), /checked again at checkout/);
  assert.doesNotMatch(view.text(), /−\$/);
  assert.deepEqual(asked(), [2]);
  view.unmount();
});
