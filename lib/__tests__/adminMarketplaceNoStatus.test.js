// The Marketplace page still opens, and says what is missing, when its settings do not load.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

async function open(status) {
  globalThis.fetch = fakeFetch(() => ({ body: { orders: [] } })).fetch;
  const { default: AdminMarketplace } = loadFile('components/AdminMarketplace.js', {
    real: ['MarketplaceOrders', 'MarketplaceSearch'],
    mocks: { 'next/navigation': { useRouter: () => ({ refresh() {} }) } },
  });
  const view = render(AdminMarketplace, { initial: { status, suppliers: [{ name: 'cj', label: 'CJ' }], connections: [] } });
  await view.settle();
  return view;
}

test('without the settings the page opens, says so, and does not claim anything is switched off', async () => {
  const view = await open(null);
  assert.match(view.textOf(view.find((n) => n.props.role === 'alert')), /settings could not be loaded/);
  assert.doesNotMatch(view.text(), /switched off/);
  assert.equal(view.find('MarketplaceSettings'), null);
  assert.ok(view.find('MarketplaceSuppliers') && view.find('MarketplaceDrafts'));
});

test('with the settings every section is shown', async () => {
  const view = await open({ mode: 'live', providers: [{ name: 'cj' }], settings: { default_markup: 40 } });
  assert.equal(view.find((n) => n.props.role === 'alert'), null);
  assert.ok(view.find('MarketplaceSettings') && view.find('MarketplaceImport'));
  assert.match(view.text(), /Supplier orders/);
});
