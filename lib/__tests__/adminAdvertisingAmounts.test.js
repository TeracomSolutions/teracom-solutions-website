// An amount that cannot be read is refused by name and nothing is sent, so a limit or a day's spend is never lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

const DATA = {
  rules: { mode: 'live', monthly_cap_total: 2000, max_cost_per_sale: 40, judge_after: 50, pause_out_of_stock: true, pause_below_cost: true, caps: { meta: 500 } },
  modes: ['off', 'prepare', 'live'], today: '2026-12-01',
  platforms: [{ name: 'meta', label: 'Facebook and Instagram', connected: true, can_create: true }, { name: 'google', label: 'Google' }],
  month: { spend_cents: 0, projected_cents: 0, by_platform: {}, cap_total: 2000 },
  campaigns: [{ id: 'c1', name: 'Cables', platform: 'meta', platform_label: 'Meta', status: 'live', totals: {}, method: 'api' }],
};

function open(tab) {
  const { fetch, calls } = fakeFetch(() => ({ body: DATA }));
  globalThis.fetch = fetch;
  const { default: AdminAdvertising } = loadFile('components/AdminAdvertising.js', {
    mocks: { 'components/AdminTabs.js': { default: ({ tabs }) => tabs.find((t) => t.key === tab).content } },
  });
  const view = render(AdminAdvertising, { initial: DATA });
  const box = (label) => view.all('label').find((l) => view.textOf(l).startsWith(label)).children.find((n) => n.type === 'input');
  return { view, box, sent: () => calls.filter((c) => c.method !== 'GET') };
}

async function saveRules(label, value) {
  const page = open('rules');
  await page.view.change(page.box(label), { value });
  await page.view.submit(page.view.find('form'));
  return page;
}

for (const typed of ['$750', '1,000', ' $1,250.50 ']) {
  test(`a platform limit typed as "${typed}" is saved as that amount`, async () => {
    const { view, sent } = await saveRules('Facebook', typed);
    assert.equal(sent()[0].body.caps.meta, Number(typed.replace(/[$,\s]/g, '')));
    assert.match(view.text(), /Rules saved\./);
  });
}

for (const [label, named] of [['Facebook', /Facebook and Instagram/], ['Most to spend on all', /in a month/], ['Pause a campaign when each', /each sale/], ['…judged', /judge/]]) {
  test(`"${label}" that cannot be read is refused by name and nothing is sent`, async () => {
    const { view, box, sent } = await saveRules(label, '500 dollars');
    assert.deepEqual(sent(), []);
    const alert = view.textOf(view.find((n) => n.props.role === 'alert'));
    assert.match(alert, named);
    assert.match(alert, /Nothing was saved/);
    assert.equal(box(label).props.value, '500 dollars', 'what was typed stays');
  });
}

test('a limit left blank on purpose is still removed, and the others are kept', async () => {
  const { sent } = await saveRules('Facebook', '');
  assert.deepEqual(sent()[0].body, {
    mode: 'live', monthly_cap_total: 2000, max_cost_per_sale: 40, judge_after: 50, pause_out_of_stock: true, pause_below_cost: true,
    caps: { meta: null, google: null },
  });
});

async function saveResults(values) {
  const page = open('campaigns');
  await page.view.click('Record results');
  for (const [label, value] of Object.entries(values)) await page.view.change(page.box(label), { value });
  await page.view.submit(page.view.find((n) => n.props.className === 'admin-form ads-record'));
  return page;
}

for (const values of [{ 'Spent': 'about 50' }, { 'Spent': ' ' }, { 'Spent': '50', 'Clicks': 'ten' }, { 'Spent': '50', 'Sales value': 'n/a' }]) {
  test(`results that cannot be read are refused: ${JSON.stringify(values)}`, async () => {
    const { view, sent } = await saveResults(values);
    assert.deepEqual(sent(), []);
    assert.match(view.textOf(view.find((n) => n.props.role === 'alert')), /Nothing was saved/);
  });
}

test('results that can be read are sent as before, blanks as 0', async () => {
  const { sent } = await saveResults({ 'Spent': '$1,050.25', 'Clicks': '1,200' });
  assert.deepEqual(sent()[0].body, { day: '2026-12-01', spend_cents: 105025, clicks: 1200, impressions: 0, conversions: 0, revenue_cents: 0 });
});
