// The order page says what really happened to a step: the backend answers 200 for a step that failed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

const detail = (status) => ({
  order: { id: 'o1', status: 'processing', customer: {}, totals: {} }, lines: [], ledger: [], gap_cents: 0,
  steps: [{ name: 'invoice', status, calls: [] }],
});

async function press(label, status, answer) {
  const { fetch, calls } = fakeFetch(() => ({ body: answer }));
  globalThis.fetch = fetch;
  globalThis.window = { confirm: () => true };
  let refreshed = 0;
  const { default: AdminOrderDetail } = loadFile('components/AdminOrderDetail.js', {
    mocks: { 'next/navigation': { useRouter: () => ({ refresh() { refreshed += 1; } }) } },
  });
  const view = render(AdminOrderDetail, { detail: detail(status) });
  await view.click(view.find((n) => n.type === 'button' && view.textOf(n).trim().startsWith(label)));
  delete globalThis.window;
  const alerts = view.all((n) => n.props.role === 'alert' || String(n.props.className || '').includes('form-error')).map(view.textOf).join(' ');
  return { text: view.text(), alerts, calls, refreshed };
}

test('a step Zoho refused is shown as failed, with the reason', async () => {
  const { text, alerts, calls, refreshed } = await press('Approve', 'awaiting_approval', { result: { status: 'failed', message: 'Zoho said the item is inactive.' } });
  assert.match(calls[0].url, /\/api\/admin\/orders\/o1\/steps\/invoice\/approve$/);
  assert.match(alerts, /failed\. Zoho said the item is inactive\./);
  assert.doesNotMatch(text, /success/);
  assert.equal(refreshed, 1);
});

test('a step that was only a preview is shown as not sent', async () => {
  const { text, alerts } = await press('Approve', 'preview', { result: { status: 'preview', message: 'Preview mode: nothing is sent to Zoho.' } });
  assert.match(alerts, /not sent\. Preview mode: nothing is sent to Zoho\./);
  assert.doesNotMatch(text, /success/);
});

test('a step that ran is shown as done and not as an error', async () => {
  const { text, alerts } = await press('Approve', 'awaiting_approval', { result: { status: 'done', message: '' } });
  assert.match(text, /: done\./);
  assert.equal(alerts, '');
});

test('a step that could not be prepared is shown as failed, with the reason', async () => {
  const { alerts } = await press('Prepare', 'pending', { steps: [{ name: 'invoice', status: 'failed', error: 'No Zoho customer.' }] });
  assert.match(alerts, /could not be prepared\. No Zoho customer\./);
});
