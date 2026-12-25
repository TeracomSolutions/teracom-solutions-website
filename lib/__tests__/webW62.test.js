// The status page and /api/status (job W62, findings P-M9 and PP2-M8): only what was checked is said, and a short
// saved answer serves repeated calls. No network: the service and the publishers are stand-ins.
import assert from 'node:assert';
import fs from 'node:fs';
import { afterEach, test } from 'node:test';
import ts from 'typescript';

// The real file with stand-ins for what it uses; loaded afresh each time, so nothing is kept between tests.
function load(file, mocks) {
  const mod = { exports: {} };
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, allowJs: true, esModuleInterop: true },
  });
  const require = (spec) => { assert.ok(mocks[spec], `No stand-in for ${spec}`); return { __esModule: true, ...mocks[spec] }; };
  new Function('require', 'module', 'exports', outputText)(require, mod, mod.exports);
  return mod.exports;
}
const jsx = (type, props) => ({ type, props });
const { fetch: realFetch } = globalThis;
const { now } = Date;
afterEach(() => { globalThis.fetch = realFetch; Date.now = now; delete process.env.STATUS_PAGE; });

const late = () => { throw Object.assign(new Error('late'), { name: 'TimeoutError' }); };
const down = () => { throw new TypeError('fetch failed'); };
const code = (status) => () => ({ ok: status < 400, status, headers: new Headers(), json: async () => ({ version: '1.2', build_time: '2026-12-01' }) });
const calls = [];
function serve(health) {
  calls.length = 0;
  globalThis.fetch = async (url) => { calls.push(url); return url.endsWith('/healthz') ? health() : code(200)(); };
}
const asked = (end) => calls.filter((url) => url.endsWith(end)).length;
const later = (ms) => { const at = Date.now(); Date.now = () => at + ms; };

const text = (node) => {
  if (Array.isArray(node)) return node.map(text).join('');
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node !== 'object') return String(node);
  return typeof node.type === 'function' ? text(node.type(node.props)) : `${text(node.props.children)} `;
};
function statusPage(health) {
  serve(health);
  const Page = load('app/status/page.js', {
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    'next/navigation': { notFound() { throw new Error('not found'); } },
    '@/lib/config': { BACKEND_API_URL: 'http://service.test' },
  }).default;
  return async () => text(await Page());
}
function statusFeed(health, extra = {}) {
  serve(health);
  const { GET } = load('app/api/status/route.js', {
    'next/server': { NextResponse: { json: (body) => body } },
    '@/lib/config': { BACKEND_API_URL: 'http://service.test' },
    '@/lib/analytics': { GA_MEASUREMENT_ID: 'x', GOOGLE_SITE_VERIFICATION: 'x' },
    '@/lib/industryNews': { FEED_HEADERS: {}, NEWS_SOURCES: [], getSourceNews: async () => [] },
    '@/lib/newsSources': { getNewsSources: async () => [{ id: 'n', source: 'News', feed: 'http://news.test/feed' }] },
    '@/lib/seo': { BUSINESS: {}, SITE_ORIGIN: 'http://site.test' },
    '@/lib/services': { services: [] },
    '@/lib/brands': { brands: [] },
    '@/lib/tools': { tools: [] },
    '@/lib/catalogue': { getAllProducts: async () => [], getCatalogue: async () => ({ source: 'test' }) },
    '@/app/sitemap': { default: extra.sitemap || (async () => []) },
    '@/lib/deployInfo': { HOSTING: 'x', runningCommit: () => '' },
  });
  return GET;
}

const NO_ANSWER = /could not be reached|did not answer|answered, but/;
for (const [name, health, words, others] of [
  ['200', code(200), /The service and its database answered in \d+ ms\./, NO_ANSWER],
  ['503', code(503), /The service answered, but said it is not working properly \(code 503\)/, /did not answer|could not be reached|answered in/],
  ['a time out', late, /The service did not answer within 5 seconds/, /answered, but|could not be reached|answered in/],
  ['no connection', down, /The service could not be reached/, /within 5 seconds|answered/],
]) {
  test(`Status page, ${name}: the words are true`, async () => {
    const shown = await statusPage(health)();
    assert.match(shown, words);
    assert.doesNotMatch(shown, others);
    assert.doesNotMatch(shown, /Everything is working|accounts and checkout/);
    assert.match(shown, /Not checked here: card payments, emails/);
    assert.match(shown, name === '200' ? /The website and store are answering/ : /The online store is having problems/);
  });
}

for (const [name, health, answered, words] of [
  ['200', code(200), true, /service and its database answered/],
  ['503', code(503), true, /answered, but said it is not working properly \(code 503\)/],
  ['a time out', late, false, /did not answer within 4 seconds/],
  ['no connection', down, false, /could not be reached/],
]) {
  test(`Status feed, ${name}: the words are true`, async () => {
    const { checks, overallMeans, integrations: { backend } } = await statusFeed(health)();
    assert.strictEqual(backend.answered, answered);
    assert.match(backend.detail, words);
    assert.deepStrictEqual([checks.backend, backend.reachable], [name === '200', name === '200']);
    assert.match(overallMeans, /Payments, invoices, emails and Ask Tera were not tried/);
  });
}

test('Repeated visits use the saved answer, with the time it was made, then check again', async () => {
  const open = statusPage(code(200));
  const [first] = await Promise.all([open(), open(), open()]);
  later(29 * 1000);
  assert.strictEqual(await open(), first);
  assert.deepStrictEqual([asked('/healthz'), asked('/about/version')], [1, 1]);
  later(2 * 1000);
  await open();
  assert.strictEqual(asked('/healthz'), 2);
});

test('Repeated calls to the feed use the saved answer, publishers included, then check again', async () => {
  const get = statusFeed(code(200));
  const [first] = await Promise.all([get(), get(), get()]);
  later(59 * 1000);
  assert.strictEqual((await get()).generatedAt, first.generatedAt);
  assert.deepStrictEqual([asked('/healthz'), asked('/feed')], [1, 1]);
  later(2 * 1000);
  await get();
  assert.deepStrictEqual([asked('/healthz'), asked('/feed')], [2, 2]);
});

test('A check of the feed that failed is not kept', async () => {
  let fail = true;
  const get = statusFeed(code(200), { sitemap: async () => { if (fail) throw new Error('no sitemap'); return []; } });
  await assert.rejects(get());
  fail = false;
  assert.strictEqual((await get()).content.sitemapPages, 0);
});

test('The page can still be turned off', async () => {
  process.env.STATUS_PAGE = 'off';
  await assert.rejects(statusPage(code(200))(), /not found/);
  assert.strictEqual(calls.length, 0);
});
