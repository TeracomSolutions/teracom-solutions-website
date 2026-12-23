// P-M7: a quote request keeps its total and says what was cut.
// The two real routes run here with a made-up customer, catalogue and lead service: nothing is sent anywhere.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';


const ROOT = new URL('../../', import.meta.url);
const fake = {
  products: [],
  customer: { id: 'c1', email: 'buyer@example.com', first_name: 'Sam', pricing_tier: null },
  leads: [],
};
globalThis.webW63 = fake;
const stand = (source) => `data:text/javascript,${encodeURIComponent(`const f = globalThis.webW63; ${source}`)}`;
const STAND_INS = {
  '@/lib/api/leads': stand('export const submitLead = async (lead) => { f.leads.push(lead); };'),
  '@/lib/catalogue': stand('export const getAllProducts = async () => f.products; export const getCatalogue = async () => ({ products: f.products });'),
  '@/lib/api/customerAuth': stand('export const getCurrentCustomer = async () => f.customer;'),
  '@/lib/estimatorRoute': stand('export const sameOrigin = () => true; export const signedInCustomer = async () => ({ customer: f.customer, pricing: { id: "c1", tier: null } });'),
  '@/lib/rateLimit': stand('export const checkSharedRateLimit = async () => ({ allowed: true }); export const clientIpFromRequest = () => ""; export const rateLimitResponse = () => null;'),
  'next/headers': stand('export const cookies = async () => ({ get: () => ({ value: "token" }) });'),
};
registerHooks({
  resolve(specifier, context, next) {
    if (STAND_INS[specifier]) return { url: STAND_INS[specifier], format: 'module', shortCircuit: true };
    if (specifier === 'next/server') return next('next/server.js', context);
    if (specifier.startsWith('@/')) {
      const url = new URL(`${specifier.slice(2)}.js`, ROOT);
      if (existsSync(fileURLToPath(url))) return { url: url.href, format: 'module', shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const { POST: estimatorQuote } = await import('../../app/api/tools/estimator/quote/route.js');
const { POST: sitePlanQuote } = await import('../../app/api/tools/site-plan-quote/route.js');

const product = (id, cents, name = `Product ${id}`) => ({ id, name, sku: `SKU-${id}`, tierPricesCents: cents === null ? {} : { member: cents }, priceCents: cents });
const line = (productId, qty, extra = {}) => ({ type: 'product', productId, qty, name: `Browser name ${productId}`, sku: `OLD-${productId}`, unitCents: 99900, ...extra });

/** Sends one request to a route and gives back the message Sales would get. */
async function send(route, body) {
  fake.leads = [];
  const res = await route(new Request('http://localhost/api', { method: 'POST', body: JSON.stringify(body) }));
  return { status: res.status, message: fake.leads[0]?.message };
}
const estimate = (lines, extra = {}) => ({ estimate: { name: 'Warehouse', sections: Array.from({ length: Math.ceil(lines.length / 150) }, (_, i) => ({ title: `S${i}`, lines: lines.slice(i * 150, (i + 1) * 150) })) }, ...extra });

test('estimator: a list over 8,000 characters keeps its total and says what was cut', async () => {
  fake.products = Array.from({ length: 300 }, (_, i) => product(`p${i}`, 1100, `Camera number ${i} with a long description`));
  const { message } = await send(estimatorQuote, estimate(fake.products.map((p) => line(p.id, 2)), { notes: 'n'.repeat(2000) }));
  assert.ok(message.length <= 8000, `${message.length} characters`);
  assert.match(message, /Materials at their store price: \$6,600\.00 inc GST/);
  const sent = message.split('\n').filter((l) => l.startsWith('2 x '));
  const [, cut, all, first] = message.match(/the last (\d+) of (\d+) lines were cut, starting with SKU-(\w+)\./);
  assert.equal(Number(all), 300);
  assert.equal(sent.length + Number(cut), 300);
  assert.equal(first, `p${sent.length}`);
  assert.ok(sent.every((l) => l.endsWith('at their price)')), 'no line is cut part way');
});

test('estimator: a list that fits is sent whole, total first, with no word of a cut', async () => {
  fake.products = [product('a', 22000), product('b', 1000)];
  const { message } = await send(estimatorQuote, estimate([line('a', 2), line('b', 1)]));
  assert.match(message, /Product a[\s\S]*Product b/);
  assert.ok(message.indexOf('$450.00 inc GST') < message.indexOf('Product a'));
  assert.doesNotMatch(message, /were cut|not in this total/);
});

test('site plan: a list over 8,000 characters keeps its total and says what was cut', async () => {
  fake.products = [product('cam', 1000, `Camera ${'x'.repeat(250)}`)];
  const lines = Array.from({ length: 80 }, () => ({ key: 'camera', qty: 1, productId: 'cam' }));
  const { message } = await send(sitePlanQuote, { planName: 'Shop', deviceCount: 80, lines, notes: 'n'.repeat(2000) });
  assert.ok(message.length <= 8000, `${message.length} characters`);
  assert.match(message, /Parts priced online: \$800\.00 inc\. GST/);
  const sent = message.split('\n').filter((l) => l.includes('$10.00')).length;
  const [, cut, all] = message.match(/the last (\d+) of (\d+) lines were cut/);
  assert.deepEqual([Number(all), sent + Number(cut)], [80, 80]);
});
