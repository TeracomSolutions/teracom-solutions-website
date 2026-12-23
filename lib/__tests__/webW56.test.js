// The console Marketplace screens: new values after a save (A-M5), a failed load said plainly (A-M3), cents (PP2-M4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

const STATUS = { mode: 'live', orders_enabled: false, providers: [{ name: 'cj', label: 'CJ' }], settings: { default_markup: 40, usd_to_aud: 1.55 } };
const CJ = { name: 'cj', label: 'CJ', status: 'not_set_up', can_search: false };
const NEW_STATUS = { ...STATUS, settings: { ...STATUS.settings, default_markup: 55 } };
const alerts = (view) => view.all((n) => n.props.role === 'alert').map(view.textOf).join(' ');

// Opens the whole screen; `after` answers each request made once the page is open.
async function open(after, initial = {}) {
  const net = fakeFetch((url) => (url.endsWith('/orders') ? { body: { orders: [] } } : after(url)));
  globalThis.fetch = net.fetch;
  const { default: AdminMarketplace } = loadFile('components/AdminMarketplace.js', {
    real: ['MarketplaceImport', 'MarketplaceOrders'],
    mocks: { 'next/navigation': { useRouter: () => ({ refresh() {} }) } },
  });
  const view = render(AdminMarketplace, { initial: { status: STATUS, suppliers: [CJ], connections: [{ key: 'mp_cj' }], ...initial } });
  await view.settle();
  view.calls = net.calls;
  view.save = async () => { view.find('MarketplaceSettings').props.onChanged(); await view.settle(); };
  return view;
}
const saved = (url) => {
  if (url.endsWith('/status')) return { body: NEW_STATUS };
  if (url.endsWith('/suppliers')) return { body: { suppliers: [{ ...CJ, status: 'connected', can_search: true }] } };
  return { body: [{ key: 'marketplace' }, { key: 'mp_cj', status: 'saved' }, { key: 'stripe' }] };
};

test('after a save the new settings, suppliers and keys are shown', async () => {
  const view = await open(saved);
  await view.save();
  assert.equal(view.find('MarketplaceSettings').props.status.settings.default_markup, 55);
  assert.equal(view.find('MarketplaceSuppliers').props.suppliers[0].status, 'connected');
  assert.deepEqual(view.find('MarketplaceSuppliers').props.connections.map((c) => c.key), ['marketplace', 'mp_cj']);
  assert.equal(alerts(view), '');
});

test('the import forms use the new default markup, unless one was typed', async () => {
  const view = await open(saved);
  const box = () => view.find((n) => n.props.id === 'mp-m-markup');
  await view.save();
  assert.equal(box().props.value, '55');
  await view.change(box(), { value: '12' });
  await view.save();
  assert.equal(box().props.value, '12');
});

test('a part that could not be refreshed keeps its old values and says so', async () => {
  const view = await open((url) => (url.endsWith('/status') ? { status: 502, body: { error: 'down' } } : saved(url)));
  await view.save();
  assert.equal(view.find('MarketplaceSettings').props.status.settings.default_markup, 40);
  assert.equal(view.find('MarketplaceSuppliers').props.suppliers[0].status, 'connected');
  assert.match(alerts(view), /Some of this page could not be refreshed/);
});

test('refused connections answer as an error: said once by the key form, not as a failed refresh', async () => {
  const refused = (url) => (url.endsWith('/connections') ? { status: 403, body: { error: 'Refused' } } : saved(url));
  const without = await open(refused, { connections: [], connectionsRefused: true });
  await without.save();
  assert.equal(alerts(without), '');
  const had = await open(refused);
  await had.save();
  assert.match(alerts(had), /could not be refreshed/);
  assert.equal(had.find('MarketplaceSuppliers').props.connections.length, 1);
});

test('supplier orders that did not load are not "Loading" or "none"', async () => {
  let status = 502;
  globalThis.fetch = fakeFetch(() => ({ status, body: { error: 'The server is down.', orders: [] } })).fetch;
  const { default: Orders } = loadFile('components/MarketplaceOrders.js');
  const view = render(Orders, { status: STATUS });
  assert.match(view.text(), /Loading/);
  await view.settle();
  assert.match(alerts(view), /supplier orders could not be loaded/);
  assert.doesNotMatch(view.text(), /Loading|No supplier orders yet/);
  status = 200;
  await view.submit(view.find('form'));
  assert.equal(alerts(view), '');
  assert.match(view.text(), /No supplier orders yet/);
});

test('a supplier price of 12.50 is accepted by the box and sent as typed', async () => {
  const view = await open(() => ({ body: { status: 'created' } }));
  const box = () => view.find((n) => n.props.id === 'mp-m-cost');
  // A browser refuses a number that is not a whole number of steps; with no step set, a step is 1.
  const steps = 12.5 / Number(box().props.step || 1);
  assert.equal(steps, Math.round(steps), 'the browser accepts 12.50');
  await view.change(box(), { value: '12.50' });
  await view.submit(view.all('form')[1]);
  const sent = view.calls.find((c) => c.url.endsWith('/products/manual'));
  assert.equal(sent.body.cost, 12.5);
  assert.equal(sent.body.markup_percent, 40);
});
