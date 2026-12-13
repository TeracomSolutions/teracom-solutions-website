import assert from 'node:assert/strict';
import test from 'node:test';

import { storefrontAction, storefrontFrom } from '../storefront.js';
import { findProduct, priceCart, products, sitemap } from '../storefronts/luneva.js';

// Teracom's own site sets no storefront: every address it has today must be handled exactly as before.
const TERACOM_PATHS = [
  '/', '/store', '/store/cctv', '/store/product/abc', '/cart', '/checkout', '/checkout/complete', '/contact',
  '/teracom-ai', '/tools', '/account', '/admin', '/admin/login', '/api/admin/me', '/api/checkout/cart',
  '/api/store/products', '/api/storefront/luneva/checkout', '/g/store/cctv', '/robots.txt', '/shop', '/journal',
];

test('only a known storefront name switches it on', () => {
  assert.equal(storefrontFrom({ NEXT_PUBLIC_STOREFRONT: 'luneva' }), 'luneva');
  assert.equal(storefrontFrom({ NEXT_PUBLIC_STOREFRONT: ' LUNEVA ' }), 'luneva');
  assert.equal(storefrontFrom({ NEXT_PUBLIC_STOREFRONT: 'teracom' }), '');
  assert.equal(storefrontFrom({}), '');
  assert.equal(storefrontFrom(undefined), '');
});

test("Teracom's site: every existing address carries on as before", () => {
  for (const path of TERACOM_PATHS) assert.deepEqual(storefrontAction(path, ''), { action: 'next' }, path);
});

test("Teracom's site: the storefront's own pages and photos are not found", () => {
  assert.deepEqual(storefrontAction('/storefront/luneva', ''), { action: 'hidden' });
  assert.deepEqual(storefrontAction('/storefront/luneva/shop', ''), { action: 'hidden' });
  assert.deepEqual(storefrontAction('/storefronts/luneva/images/luneva-rock-oat.jpg', ''), { action: 'hidden' });
});

test('Luneva: public addresses are served from its own pages', () => {
  assert.deepEqual(storefrontAction('/', 'luneva'), { action: 'rewrite', path: '/storefront/luneva' });
  assert.deepEqual(storefrontAction('/shop/luneva-oat', 'luneva'), { action: 'rewrite', path: '/storefront/luneva/shop/luneva-oat' });
  assert.deepEqual(storefrontAction('/our-design', 'luneva'), { action: 'rewrite', path: '/storefront/luneva/our-design' });
  // Teracom pages such as the console or the store are not part of the Luneva shop (its own not-found page answers).
  assert.deepEqual(storefrontAction('/admin', 'luneva'), { action: 'rewrite', path: '/storefront/luneva/admin' });
});

test('Luneva: only its own API, photos and framework files pass; everything else is not found', () => {
  assert.deepEqual(storefrontAction('/api/storefront/luneva/checkout', 'luneva'), { action: 'next' });
  assert.deepEqual(storefrontAction('/storefronts/luneva/images/luneva-rock-oat.jpg', 'luneva'), { action: 'next' });
  assert.deepEqual(storefrontAction('/_next/static/x.js', 'luneva'), { action: 'next' });
  assert.deepEqual(storefrontAction('/storefront/luneva/opengraph-image.jpg', 'luneva'), { action: 'next' });
  assert.deepEqual(storefrontAction('/api/checkout/cart', 'luneva'), { action: 'not_found' });
  assert.deepEqual(storefrontAction('/api/admin/me', 'luneva'), { action: 'not_found' });
  assert.deepEqual(storefrontAction('/storefront/luneva/shop', 'luneva'), { action: 'not_found' });
  assert.deepEqual(storefrontAction('/storefronts/other/x.jpg', 'luneva'), { action: 'not_found' });
});

test('Luneva bag is priced on the server from its own list', () => {
  assert.equal(products.length, 3);
  assert.equal(findProduct('luneva-oat').priceCents, 5995);
  assert.deepEqual(priceCart([{ productId: 'luneva-oat', quantity: 2 }]).totalCents, 11990);
  assert.ok(priceCart([{ productId: 'nope', quantity: 1 }]).error);
  assert.ok(priceCart([{ productId: 'luneva-oat', quantity: 0 }]).error);
  assert.ok(priceCart([{ productId: 'luneva-oat', quantity: 21 }]).error);
  assert.ok(priceCart([]).error);
});

test('Luneva sitemap lists the menu pages that used to be missing', () => {
  const urls = sitemap('https://www.luneva.com.au').map((entry) => entry.url);
  for (const path of ['/our-design', '/journal', '/contact']) assert.ok(urls.includes(`https://www.luneva.com.au${path}`), path);
});
