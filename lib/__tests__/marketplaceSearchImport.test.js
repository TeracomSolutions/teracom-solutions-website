// Import as a draft sends the supplier the product was found at.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

const suppliers = [{ name: 'cj', label: 'CJ', can_search: true }, { name: 'dsers', label: 'DSers', can_search: true }];

async function searched() {
  const { fetch, calls } = fakeFetch((url) => (url.includes('/search')
    ? { body: { products: [{ provider_product_id: 'p1', title: 'Cable', cost_cents: 500, stock: 3 }] } }
    : { body: { status: 'created' } }));
  globalThis.fetch = fetch;
  const { default: MarketplaceSearch } = loadFile('components/MarketplaceSearch.js');
  const props = { status: { mode: 'live' }, suppliers, selected: 'cj', defaultMarkup: 40, imported: 0 };
  props.onImported = () => { props.imported += 1; };
  const view = render(MarketplaceSearch, props);
  await view.submit(view.find('form'));
  return { view, calls, props };
}

test('Import as a draft sends the product and its supplier, and says so', async () => {
  const { view, calls, props } = await searched();
  await view.click('Import as a draft');
  const sent = calls.find((c) => c.method === 'POST');
  assert.match(sent.url, /import/);
  assert.deepEqual(sent.body, { provider: 'cj', provider_product_id: 'p1', markup_percent: 40, shipping_cents: 0 });
  assert.match(view.text(), /Imported as an unpublished draft/);
  assert.equal(props.imported, 1);
});

test('choosing another supplier afterwards does not change whose product is imported', async () => {
  const { view, calls, props } = await searched();
  props.selected = 'dsers';
  await view.change(view.find('input'), { value: 'cable' }); // any change draws the screen again with the new choice
  assert.match(view.text(), /Search DSers/);
  await view.click('Import as a draft');
  assert.equal(calls.find((c) => c.method === 'POST').body.provider, 'cj');
});
