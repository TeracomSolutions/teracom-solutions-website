// The Sales page: choosing dates, and searching the orders without losing the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

const SUMMARY = {
  kpis: { orders: 2 }, change: {}, series: [], period: { bucket: 'day' }, not_tracked: [],
  top: { product: [], brand: [], category: [], supplier: [] },
  breakdowns: { state: [], coupon: [], freight: [], customer_type: [], industry: [] },
};
const order = (name) => ({ id: name, name, created_at: '2026-12-01T00:00:00Z', state: 'VIC', units: 1, total_cents: 100, discount_cents: 0 });
const param = (url, name) => new URL(url, 'http://test').searchParams.get(name) || '';

function open(answer) {
  // Like the backend: a chosen range without both dates is refused.
  const { fetch, calls } = fakeFetch((url) => {
    const own = answer && answer(url);
    if (own) return own;
    if (param(url, 'range') === 'custom' && !(param(url, 'start') && param(url, 'end'))) return { status: 400, body: { error: 'Choose a start and an end date' } };
    if (url.includes('/summary')) return { body: SUMMARY };
    return { body: { total: 2, orders: [order(`Buyer ${param(url, 'q') || 'any'} skip ${param(url, 'skip')}`)] } };
  });
  globalThis.fetch = fetch;
  globalThis.window = { scrollTo() {} };
  const { default: AdminSalesDashboard } = loadFile('components/AdminSalesDashboard.js');
  const view = render(AdminSalesDashboard);
  return { view, calls };
}
const named = (view, name) => view.find((n) => n.props.name === name);

test('choosing dates keeps the date boxes and loads only when both are given and Show is pressed', async () => {
  const { view, calls } = open();
  await view.settle();
  const before = calls.length;
  await view.change(named(view, 'range'), { value: 'custom' });
  assert.ok(named(view, 'start') && named(view, 'end'), 'the date boxes are on the page');
  assert.match(view.text(), /Choose a start and an end date, then press Show\./);
  await view.change(named(view, 'start'), { value: '2026-11-01' });
  assert.equal(view.button('Show').props.disabled, true);
  await view.change(named(view, 'end'), { value: '2026-11-30' });
  assert.equal(calls.length, before, 'nothing is asked for until Show is pressed');
  await view.click('Show');
  const asked = calls.slice(before).map((c) => c.url);
  assert.equal(asked.length, 2);
  for (const url of asked) assert.deepEqual([param(url, 'start'), param(url, 'end')], ['2026-11-01', '2026-11-30']);
  assert.ok(view.find('AdminSalesSnapshot'), 'the figures are shown');
});

test('an error leaves the period and the dates on the page, so they can be changed', async () => {
  const { view } = open((url) => (param(url, 'start') === '2026-12-31' ? { status: 400, body: { error: 'The start date is after the end date' } } : null));
  await view.settle();
  await view.change(named(view, 'range'), { value: 'custom' });
  await view.change(named(view, 'start'), { value: '2026-12-31' });
  await view.change(named(view, 'end'), { value: '2026-12-01' });
  await view.click('Show');
  assert.match(view.text(), /The start date is after the end date/);
  assert.equal(named(view, 'start').props.value, '2026-12-31');
  await view.change(named(view, 'start'), { value: '2026-11-01' });
  await view.click('Show');
  assert.ok(view.find('AdminSalesSnapshot'));
});

const searchBox = (view) => view.find((n) => String(n.props.placeholder || '').startsWith('Search by name'));
const searchForm = (view) => view.find('form');

test('typing in the order search asks for nothing and leaves the page as it is', async () => {
  const { view, calls } = open();
  await view.settle();
  const before = calls.length;
  await view.change(searchBox(view), { value: 'a' });
  await view.change(searchBox(view), { value: 'ab' });
  assert.equal(calls.length, before);
  assert.equal(searchBox(view).props.value, 'ab');
  await view.submit(searchForm(view));
  assert.deepEqual(calls.slice(before).map((c) => [c.url.includes('/orders'), param(c.url, 'q')]), [[true, 'ab']], 'only the orders are asked for, once');
  assert.match(view.text(), /Buyer ab skip 0/);
});

test('while orders load, the figures, the search box and the orders section stay', async () => {
  let release;
  const { view } = open((url) => (param(url, 'q') === 'slow' ? new Promise((done) => { release = () => done({ body: { total: 1, orders: [order('Slow buyer')] } }); }) : null));
  await view.settle();
  await view.change(searchBox(view), { value: 'slow' });
  searchForm(view).props.onSubmit({ preventDefault() {} });
  await view.settle();
  assert.ok(view.find('AdminSalesSnapshot') && searchBox(view));
  assert.ok(view.find((n) => n.props.id === 'sales-orders'));
  release();
  await view.settle();
  assert.match(view.text(), /Slow buyer/);
});

test('an older answer that arrives late does not replace a newer one', async () => {
  let late;
  const { view } = open((url) => (param(url, 'q') === 'old' ? new Promise((done) => { late = () => done({ body: { total: 1, orders: [order('Old buyer')] } }); }) : null));
  await view.settle();
  for (const text of ['old', 'new']) {
    await view.change(searchBox(view), { value: text });
    searchForm(view).props.onSubmit({ preventDefault() {} });
    await view.settle();
  }
  late();
  await view.settle();
  assert.match(view.text(), /Buyer new skip 0/);
  assert.doesNotMatch(view.text(), /Old buyer/);
});

test('orders that fail to load say so in the orders section and keep the figures', async () => {
  const { view } = open((url) => (url.includes('/orders') ? { status: 502, body: { error: 'The sales orders could not be loaded.' } } : null));
  await view.settle();
  assert.ok(view.find('AdminSalesSnapshot'));
  assert.match(view.text(), /The sales orders could not be loaded\./);
});

test('the export buttons say that they export this page of orders', async () => {
  const { view } = open();
  await view.settle();
  assert.ok(view.button('Export this page of orders (CSV)'));
  assert.ok(view.button('Download this page (CSV)'));
});
