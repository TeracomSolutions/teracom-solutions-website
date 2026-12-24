// P-M7 and P-M8: a quote request keeps its total and says what was cut, and names the lines the total leaves out.
// The two real routes run here with a made-up customer, catalogue and lead service: nothing is sent anywhere.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

import { cleanEstimate, estimateCsv, estimateTotals } from '../estimator.js';
import { makeProposalPdf } from '../estimatorPdf.js';
import { priceEstimate } from '../estimatorPricing.js';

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

test('estimator: unavailable and unpriced lines are named and left out of the total', async () => {
  fake.products = [product('a', 22000), product('quiet', null), { ...product('plan', 5000), type: 'subscription' }];
  const { message } = await send(estimatorQuote, estimate([line('a', 2), line('quiet', 3), line('gone', 4, { name: 'Old\ncamera' }), line('plan', 1)]));
  assert.match(message, /Materials at their store price: \$440\.00 inc GST \(not in this total: 1 line with no store price, 2 lines no longer in the store\)/);
  assert.match(message, /^3 x SKU-quiet Product quiet \(no store price, not in the total\)$/m);
  assert.match(message, /^4 x OLD-gone Old camera \(no longer in the store, not in the total\)$/m);
  assert.match(message, /^1 x OLD-plan .*no longer in the store/m);
});

test('estimator: on a long list the lines left out of the total come first, so they are not the ones cut', async () => {
  fake.products = Array.from({ length: 300 }, (_, i) => product(`p${i}`, 1100, `Camera number ${i} with a long description`));
  const { message } = await send(estimatorQuote, estimate([...fake.products.map((p) => line(p.id, 1)), line('gone', 1)]));
  assert.match(message, /OLD-gone/);
  assert.match(message, /were cut/);
});

test('estimator: an estimate with only unavailable products is still refused', async () => {
  fake.products = [];
  const { status, message } = await send(estimatorQuote, estimate([line('gone', 1)]));
  assert.deepEqual([status, message], [400, undefined]);
});

test('site plan: a chosen product that is gone or has no price is named and left out of the total', async () => {
  fake.products = [product('cam', 1000), product('quiet', null)];
  const { message } = await send(sitePlanQuote, { lines: [
    { key: 'camera', qty: 2, productId: 'cam' }, { key: 'dome', qty: 1, productId: 'gone' }, { key: 'ptz', qty: 1, productId: 'quiet' }, { key: 'siren', qty: 1, productId: '' },
  ] });
  assert.match(message, /Parts priced online: \$20\.00 inc\. GST \(3 lines to be quoted\)/);
  assert.match(message, /^1 .*: Product quiet, no store price, not in the total \(SKU-quiet\)$/m);
  assert.match(message, /^1 .*: product gone, no longer in the store, not in the total$/m);
  assert.match(message, /^1 .*: to be quoted$/m);
});

test('a product no longer in the store loses the price the browser sent and is not in the saved total', () => {
  const priced = priceEstimate(estimate([line('a', 1), line('gone', 5)]).estimate, [product('a', 1100)], { id: 'c1' });
  assert.equal(priced.sections[0].lines[1].unitCents, null);
  assert.equal(priced.totals.total_cents, 1100);
  assert.equal(priced.totals.unpriced, 1);
});

test('a line already marked unavailable is not counted, whatever price it carries', () => {
  const clean = cleanEstimate(estimate([line('a', 1, { unitCents: 1100 }), line('gone', 5, { unavailable: true })]).estimate);
  assert.equal(estimateTotals(clean).total_cents, 1100);
});

/** The text lines drawn in a PDF made by pdf-lib. */
function pdfLines(bytes) {
  const raw = Buffer.from(bytes).toString('latin1');
  const out = [];
  for (const [, body] of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let content;
    try { content = inflateSync(Buffer.from(body, 'latin1')).toString('latin1'); } catch { continue; }
    for (const [, hex] of content.matchAll(/<([0-9A-F]+)> Tj/g)) out.push(Buffer.from(hex, 'hex').toString('latin1'));
  }
  return out;
}
async function proposal(lines, showLinePrices) {
  const { estimate: raw } = estimate(lines);
  return pdfLines(await makeProposalPdf(cleanEstimate({ ...raw, proposal: { showLinePrices } })));
}

test('proposal PDF: a product that is gone or has no price is marked, and named under the total that leaves it out', async () => {
  for (const showLinePrices of [true, false]) {
    const text = await proposal([line('a', 1, { unitCents: 1100, name: 'Camera' }), line('gone', 5, { name: 'Old camera', unavailable: true }), line('quiet', 2, { name: 'Quiet camera', unitCents: null }), line('none', 0, { name: 'Zero camera', unitCents: null })], showLinePrices);
    const all = text.join('\n');
    assert.ok(text.includes('5 x Old camera (OLD-gone) - not included in the price'), all);
    assert.ok(text.includes('2 x Quiet camera (OLD-quiet) - not included in the price'), all);
    assert.ok(text.includes('1 x Camera (OLD-a)'), all);
    const total = text.indexOf('Total (inc GST)');
    assert.equal(text[total + 1], '$11.00');
    assert.match(text.slice(total).join(' '), /The total does not include: 5 x Old camera \(OLD-gone\); 2 x Quiet camera \(OLD-quiet\)\./);
    assert.ok(!text.includes('$0.00'), all);
    assert.doesNotMatch(all, /Zero camera/);
  }
});

test('proposal PDF: nothing is said when every product is in the total', async () => {
  assert.doesNotMatch((await proposal([line('a', 1, { unitCents: 1100 })], true)).join('\n'), /not include/);
});

test('CSV: a product no longer in the store shows no cost', () => {
  const csv = estimateCsv(cleanEstimate(estimate([line('gone', 5, { unavailable: true })]).estimate));
  assert.match(csv, /"OLD-gone","Browser name gone","5","","0\.00","0\.00"/);
});
