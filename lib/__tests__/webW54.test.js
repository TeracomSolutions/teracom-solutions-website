// Staff screens say "could not load" when a load fails, and never "there is nothing" or "Loading" for ever (A-M3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
const fails = (status) => async () => { throw new ApiError('Refused', status); };
const answers = (value) => async () => value;

// Opens a page. `calls` maps a backend helper file to the functions the page uses from it.
async function open(page, calls, real = []) {
  const mocks = {
    'next/headers': { cookies: async () => ({ get: () => ({ value: 'token' }) }) },
    'next/navigation': { redirect: (to) => { throw new Error('went to ' + to); } },
    '@/lib/api/client': { ApiError },
    'lib/api/client.js': { ApiError },
    '@/lib/catalogue': { getAllProducts: async () => [] },
    ...calls,
  };
  const view = render(await loadFile(`app/admin/${page}/page.js`, { mocks, real }).default({}));
  await view.settle();
  return view;
}
const screen = (name, props) => render(loadFile(`components/${name}.js`, { real: ['AdminListPager'] }).default, props);
const alerts = (view) => view.all((n) => n.props.role === 'alert').map(view.textOf).join(' ');

const COUPON = { id: 'c1', code: 'SAVE', label: 'Save', discount_type: 'percent', discount_value: 5, active: true, redemptions: 0 };
const couponCalls = (staffMe, listCoupons) => ({
  '@/lib/adminApi': { staffSessionIsValid: async () => true }, '@/lib/api/adminAuth': { staffMe }, '@/lib/api/adminCoupons': { listCoupons },
});
const ADMIN = { id: 'u1', email: 'a@example.com', staff_role: 'platform_admin' };

test('coupons: a failed load says so, not "No codes yet"', async () => {
  globalThis.fetch = fakeFetch(() => ({ status: 502 })).fetch;
  const view = await open('coupons', couponCalls(answers(ADMIN), fails(0)), ['AdminCouponManager']);
  assert.match(alerts(view), /codes could not be loaded/);
  assert.doesNotMatch(view.text(), /No codes yet/);
  assert.ok(view.button('Create code'), 'a code can still be made');
});

test('coupons: the message goes when the second try loads, and an empty list still says so', async () => {
  globalThis.fetch = fakeFetch(() => ({ body: { coupons: [] } })).fetch;
  const view = await open('coupons', couponCalls(answers(ADMIN), fails(0)), ['AdminCouponManager']);
  assert.equal(alerts(view), '');
  assert.match(view.text(), /No codes yet/);
});

test('coupons: a list that could not be loaded again after a change says it may be out of date', async () => {
  globalThis.fetch = fakeFetch((url, options) => (options.method === 'PATCH' ? { body: { ...COUPON, active: false } } : { status: 502 })).fetch;
  const view = screen('AdminCouponManager', { initialCoupons: [COUPON] });
  await view.click('Switch off');
  assert.match(alerts(view), /may be out of date/);
  assert.match(view.text(), /SAVE/);
});

test('coupons: access that could not be checked is not called no access', async () => {
  const view = await open('coupons', couponCalls(fails(0), answers({ coupons: [] })));
  assert.match(alerts(view), /could not be checked/);
  assert.doesNotMatch(view.text(), /do not have access/);
});

test('account: permission sets that did not load are not "No permission sets yet"', async () => {
  const account = (listPermissionProfiles) => open('account', {
    '@/lib/api/adminAuth': { staffMe: answers(ADMIN), staffMfaStatus: answers({ enabled: true }), getStaffSession: answers({ idle_minutes: 15 }) },
    '@/lib/api/adminStaffUsers': { listStaffUsers: answers([]), fetchPermissionsCatalogue: answers({ sections: [], presets: [] }), listPermissionProfiles },
  });
  const panel = async (list) => {
    const tab = (await account(list)).find('AdminTabs').props.tabs.find((t) => t.key === 'permission-sets');
    return screen('AdminPermissionSets', tab.content.props);
  };
  const failed = await panel(fails(500));
  assert.match(alerts(failed), /permission sets could not be loaded/);
  assert.doesNotMatch(failed.text(), /No permission sets yet/);
  const empty = await panel(answers([]));
  assert.match(empty.text(), /No permission sets yet/);
  assert.equal(alerts(empty), '');
});

for (const [name, answer] of [['a refused answer', () => ({ status: 500 })], ['no answer', () => { throw new Error('down'); }]]) {
  test(`sales: ${name} for the carts panel is not "Loading" for ever`, async () => {
    globalThis.fetch = fakeFetch(answer).fetch;
    const view = screen('AdminSalesSnapshot', { summary: { kpis: {} }, orders: { orders: [] }, openDetail() {} });
    await view.settle();
    assert.match(alerts(view), /carts could not be loaded/);
    assert.doesNotMatch(view.text(), /Loading/);
  });
}

test('analytics: a failed load does not say Google is not connected', async () => {
  const analytics = (fetchAnalytics) => open('website-data/analytics', { '@/lib/api/adminSeoInsights': { fetchAnalytics } }, ['AdminSeoAnalytics']);
  const failed = await analytics(fails(500));
  assert.match(alerts(failed), /Google Analytics figures could not be loaded/);
  assert.doesNotMatch(failed.text(), /not connected/);
  assert.match((await analytics(answers({ connected: false }))).text(), /Google is not connected yet/);
});

// A section of a page that used to vanish when its load failed.
const PARTS = [
  ['website-data/shopping', '@/lib/api/adminSeoInsights', 'fetchMerchant', 'AdminSeoMerchant', /Merchant Center/],
  ['assistant', '@/lib/api/adminCodeRequests', 'fetchCodeRequests', 'AdminCodeRequests', /Code changes/],
];
for (const [page, file, call, part, words] of PARTS) {
  test(`${page}: a part that did not load is named, not left out`, async () => {
    const failed = await open(page, { [file]: { [call]: fails(500) } });
    assert.match(alerts(failed), words);
    assert.match(alerts(failed), /could not be loaded/);
    const refused = await open(page, { [file]: { [call]: fails(403) } });
    assert.match(alerts(refused), /You do not have access to/);
    await assert.rejects(open(page, { [file]: { [call]: fails(401) } }), /went to \/admin\/login/);
    const good = await open(page, { [file]: { [call]: answers({ enabled: true }) } });
    assert.ok(good.find(part));
    assert.equal(alerts(good), '');
  });
}

test('support: a conversation that did not load says so, and opening it again tries again', async () => {
  let status = 500;
  globalThis.fetch = fakeFetch(() => ({ status, body: { messages: [{ id: 'm1', role: 'user', content: 'Which ink fits?' }] } })).fetch;
  const summary = { library: { status: 'ok' }, last_30_days: {}, local_models: [], settings: {} };
  const row = { id: 'v1', customer: 'Ann', email: 'ann@example.com', first_question: 'Ink?', messages: 2 };
  const view = screen('AdminSupport', { initial: { summary, facts: [], unanswered: [], conversations: [row] } });
  const head = () => view.find((n) => n.props.className === 'support-conversation-head');
  await view.click(head());
  assert.match(alerts(view), /conversation could not be loaded/);
  assert.doesNotMatch(view.text(), /Loading/);
  status = 200;
  await view.click(head());
  await view.click(head());
  assert.match(view.text(), /Which ink fits/);
  assert.equal(alerts(view), '');
});
