// A console page that loads several sections shows the ones the person may see and names the one they may not.
import test from 'node:test';
import assert from 'node:assert/strict';

import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
class Redirected extends Error {}

const NOTICE = 'You are signed in, but you do not have access to this page.';
const SHEET = { total: 1, skip: 0, limit: 100, tiers: [], products: [{ id: 'p1' }] };
const FACETS = { total: 1, active: 1, live: 1, categories: ['Cameras'] };
const PRICING = ['fetchTiers', 'fetchBands', 'fetchSupplierPricing', 'fetchPublishStatus', 'fetchPriceCheck'];
const CATALOG = ['fetchSheet', 'fetchFacets'];
const good = {
  '@/lib/api/adminPricing': { fetchTiers: [{ key: 'member' }], fetchBands: { sets: [] }, fetchSupplierPricing: [{ supplier_id: 's1' }], fetchPublishStatus: { ok: true }, fetchPriceCheck: null },
  '@/lib/api/adminSheet': { fetchSheet: SHEET, fetchFacets: FACETS },
  '@/lib/api/adminResources': { fetchResourceSources: [{ id: 'r1' }], resourceBrands: ['Epson'] },
  '@/lib/api/adminSeoInsights': { fetchPerformance: { connected: true }, fetchIndexingSummary: { groups: { indexed: 5 } } },
  '@/lib/api/adminMarketplace': { fetchMarketplaceStatus: { mode: 'live' }, fetchMarketplaceSuppliers: { suppliers: [] }, fetchMarketplaceConnections: [{ key: 'mp_cj' }] },
};

// Opens a page with the named backend calls answering `status`, and every other call working.
async function open(page, failing, status) {
  const mocks = {
    'next/headers': { cookies: async () => ({ get: () => ({ value: 'token' }) }) },
    'next/navigation': { redirect: (to) => { throw new Redirected(to); } },
    '@/lib/api/client': { ApiError },
    'lib/api/client.js': { ApiError },
  };
  for (const [spec, calls] of Object.entries(good)) {
    mocks[spec] = Object.fromEntries(Object.entries(calls).map(([name, answer]) => [name, async () => {
      if (failing.includes(name)) throw new ApiError('Refused', status);
      return answer;
    }]));
  }
  const Page = loadFile(`app/admin/${page}/page.js`, { mocks, real: ['AdminNoAccess'] }).default;
  return render(await Page({ searchParams: Promise.resolve({}) }));
}

const CASES = [
  // page, calls refused, words shown, sections shown, sections left out
  ['resources', ['fetchSupplierPricing'], /do not have access to Pricing/, ['AdminResourceUpload', 'AdminResourceSources'], []],
  ['catalog', ['fetchSupplierPricing'], /do not have access to Pricing/, ['AdminCatalogGrid'], []],
  ['website-data', ['fetchIndexingSummary'], /do not have access to Indexing/, ['AdminSeoOverview'], []],
  ['website-data', ['fetchPerformance'], /do not have access to the Search figures/, ['AdminSeoTabs'], ['AdminSeoOverview']],
  ['pricing', CATALOG, /do not have access to Catalog/, ['AdminPricePublish', 'AdminRrpCap', 'AdminPricingManager'], []],
  ['pricing', PRICING, /do not have access to Pricing/, ['AdminPriceList'], ['AdminPricePublish', 'AdminPriceCheck', 'AdminRrpCap', 'AdminPricingManager']],
];

for (const [page, refused, words, shown, left] of CASES) {
  test(`${page}: without ${refused[0]} the rest is shown and the missing part is named`, async () => {
    const view = await open(page, refused, 403);
    assert.match(view.text(), words);
    assert.ok(!view.text().includes(NOTICE));
    for (const name of shown) assert.ok(view.find(name), `${name} is shown`);
    for (const name of left) assert.equal(view.find(name), null, `${name} is left out`);
  });

  test(`${page}: ${refused[0]} answering 401 goes to sign in, and a fault is not called "no access"`, async () => {
    await assert.rejects(open(page, refused, 401), Redirected);
    const view = await open(page, refused, 500);
    assert.match(view.text(), /Unable to load/);
    assert.doesNotMatch(view.text(), /do not have access/);
  });
}

test('with every section allowed, no page says anything is missing', async () => {
  for (const page of ['resources', 'catalog', 'website-data', 'pricing']) {
    assert.doesNotMatch((await open(page, [], 403)).text(), /do not have access|Unable to load/, page);
  }
});

test('the parts that are allowed get their real data', async () => {
  assert.deepEqual((await open('resources', ['fetchSupplierPricing'], 403)).find('AdminResourceSources').props, { sources: [{ id: 'r1' }], suppliers: [] });
  assert.deepEqual((await open('catalog', ['fetchSupplierPricing'], 403)).find('AdminCatalogGrid').props.initial, SHEET);
  assert.deepEqual((await open('pricing', PRICING, 403)).find('AdminPriceList').props.initial, SHEET);
  assert.deepEqual((await open('pricing', CATALOG, 403)).find('AdminPricingManager').props.tiers, [{ key: 'member' }]);
});

// Marketplace: the supplier key needs Connections.
async function setUpKey(status) {
  const page = await open('marketplace', status ? ['fetchMarketplaceConnections'] : [], status);
  const { initial } = page.find('AdminMarketplace').props;
  globalThis.fetch = fakeFetch(() => ({ body: {} })).fetch;
  const supplier = { name: 'cj', label: 'CJ', shown: true, connection_key: 'mp_cj', status: 'not_set_up', method: 'api' };
  const { default: AdminMarketplace } = loadFile('components/AdminMarketplace.js', {
    real: ['MarketplaceSuppliers', 'SupplierPage'],
    mocks: { 'next/navigation': { useRouter: () => ({ refresh() {} }) } },
  });
  const view = render(AdminMarketplace, { initial: { ...initial, suppliers: [supplier] } });
  await view.settle();
  await view.find((n) => n.type === 'button' && /^CJ/.test(view.textOf(n))).props.onClick();
  await view.settle();
  await view.click('Set up key');
  await view.settle();
  return view;
}

test('Marketplace: without Connections access the key form says so, not "reload"', async () => {
  const view = await setUpKey(403);
  assert.match(view.text(), /do not have access to Connections/);
  assert.doesNotMatch(view.text(), /Reload the page to set up this key/);
});

test('Marketplace: a failed load keeps its words, and a lost session goes to sign in', async () => {
  const view = await setUpKey(500);
  assert.match(view.text(), /Reload the page to set up this key/);
  assert.doesNotMatch(view.text(), /do not have access/);
  await assert.rejects(setUpKey(401), Redirected);
  assert.ok((await setUpKey(0)).find('AdminConnectionForm'));
});
