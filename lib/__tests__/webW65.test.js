// PP unsubscribe: a network fault on the unsubscribe pages must not tell the customer their link is bad.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';

import { fakeBrowser, render, until } from './helpers/renderComponent.mjs';

const { default: UnsubscribeForm } = await import('../../components/UnsubscribeForm.js');
const { default: StopEmailsForm } = await import('../../components/StopEmailsForm.js');

const forms = [
  ['UnsubscribeForm', () => createElement(UnsubscribeForm, { customerId: 'c1', token: 't1' }), () => createElement(UnsubscribeForm, {})],
  ['StopEmailsForm', () => createElement(StopEmailsForm, { email: 'a@example.com', token: 't1' }), () => createElement(StopEmailsForm, {})],
];
const answer = (status) => async () => new Response('{}', { status });
const offline = async () => { throw new TypeError('fetch failed'); };

/** Renders a form whose requests get these answers in turn. */
async function open(form, ...answers) {
  let calls = 0;
  fakeBrowser({ fetch: () => answers[Math.min(calls++, answers.length - 1)]() });
  const page = await render(form());
  const button = () => page.container.all((n) => n.nodeName === 'BUTTON')[0];
  const press = async () => {
    await until(() => button());
    // React keeps the element's props on it; this is the click handler it would call.
    const key = Object.keys(button()).find((k) => k.startsWith('__reactProps$'));
    await button()[key].onClick();
  };
  return { ...page, button, press, calls: () => calls };
}

for (const [name, form, noLink] of forms) {
  for (const [fault, reply] of [['no connection', offline], ['502', answer(502)], ['429', answer(429)]]) {
    test(`${name}: ${fault} says try again, not that the link is bad`, async () => {
      const page = await open(form, reply);
      await page.press();
      await until(() => /try again|not valid/i.test(page.text()));
      assert.match(page.text(), /try again/i);
      assert.doesNotMatch(page.text(), /not valid/);
      page.unmount();
    });
  }

  test(`${name}: the button still works after a network fault`, async () => {
    const page = await open(form, offline, answer(200));
    await page.press();
    await until(() => /try again|not valid/i.test(page.text()));
    assert.ok(page.button(), 'the button is still there');
    await page.press();
    await until(() => page.text().startsWith('Done.'));
    assert.match(page.text(), /^Done\./);
    assert.equal(page.calls(), 2);
    page.unmount();
  });

  test(`${name}: a bad link still gets today's message`, async () => {
    const refused = await open(form, answer(400));
    await refused.press();
    await until(() => /not valid/.test(refused.text()));
    assert.match(refused.text(), /^That link is not valid\./);
    refused.unmount();
    const missing = await open(noLink, answer(200));
    await until(() => missing.text());
    assert.match(missing.text(), /^That link is not valid\./);
    assert.equal(missing.calls(), 0);
    missing.unmount();
  });
}

// The real route, with a stand-in for the backend: 422 is its answer to a link cut short.
test('/api/stop-emails: a link the backend cannot accept is a bad link, a backend fault is not', async () => {
  delete globalThis.window; // the route is server code and refuses to load in a browser
  const { POST } = await import('../../app/api/stop-emails/route.js');
  globalThis.window = globalThis;
  for (const [backend, expected] of [[422, 400], [400, 400], [500, 502], [429, 502]]) {
    fakeBrowser({ fetch: async () => new Response('{"detail":"no"}', { status: backend, headers: { 'Content-Type': 'application/json' } }) });
    const res = await POST(new Request('http://localhost/api/stop-emails', { method: 'POST', body: JSON.stringify({ e: 'a@example.com', t: 'short' }) }));
    assert.equal(res.status, expected, `backend ${backend}`);
  }
});
