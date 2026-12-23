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
