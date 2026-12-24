// What the console says about an email send that was cut off.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

test('Lead Finder has words for an email whose send has not finished', () => {
  const source = fs.readFileSync('components/AdminLeadFinder.js', 'utf8');
  const labels = new Function(`return ${source.match(/const MESSAGE_LABELS = (\{[^}]*\});/)[1]}`)();
  assert.equal(labels.sending, 'Sending, not confirmed yet');
  assert.equal(labels.sent, 'Sent');
});

async function sendNewsletter(result) {
  const item = { id: 'n1', tool: 'newsletter', title: 'March', summary: '', body: 'Hello', status: 'draft', data: {} };
  globalThis.fetch = fakeFetch((url, options) => {
    if (String(url).endsWith('/send')) return { body: { item: { ...item, status: 'sent' }, ...result } };
    return { body: options?.method === 'PUT' ? item : { items: [item] } };
  }).fetch;
  const said = [];
  globalThis.window = { confirm: () => true, alert: (text) => said.push(text) };
  const { default: AdminGrowthItems } = loadFile('components/AdminGrowthItems.js', { real: ['useListPage', 'AdminListPager'] });
  const view = render(AdminGrowthItems, { tool: 'newsletter', enabled: true });
  await view.settle();
  await view.click('Edit');
  await view.settle();
  const button = view.find((n) => n.type === 'button' && /^Send/.test(view.textOf(n)));
  await button.props.onClick();
  await view.settle();
  return said;
}

test('the customers a cut-off send left uncertain are in the numbers', async () => {
  const [text] = await sendNewsletter({ matched: 10, sent: 7, failed: 2, uncertain: 1 });
  assert.match(text, /^Sent to 7 of 10 customers; 2 failed; 1 not known, because the send was cut off/);
});

test('with none uncertain, or a backend that does not send the count, the words are as before', async () => {
  assert.deepEqual(await sendNewsletter({ matched: 3, sent: 3, failed: 0, uncertain: 0 }), ['Sent to 3 of 3 customers.']);
  assert.deepEqual(await sendNewsletter({ matched: 3, sent: 2, failed: 1 }), ['Sent to 2 of 3 customers; 1 failed.']);
});
