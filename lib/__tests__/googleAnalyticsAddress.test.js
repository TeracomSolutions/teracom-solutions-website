// What the real Google Analytics component tells Google about the page address.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { createElement as h } from 'react';

import { fakeBrowser, render, until } from './helpers/renderComponent.mjs';

const EMAIL = 'jane@customer.example';
const STOP = `http://localhost/stop-emails?e=${encodeURIComponent(EMAIL)}&t=abc123`;

/** Everything handed to Google for a page opened at `href`, or null when nothing is loaded. */
async function sentFor(href, referrer = '') {
  fakeBrowser({ fetch: async () => new Response('{}') });
  const url = new URL(href);
  globalThis.location = { href, origin: url.origin, pathname: url.pathname, search: url.search };
  const { default: GoogleAnalytics } = await import('@/components/GoogleAnalytics');
  const view = await render(h(GoogleAnalytics));
  await until(() => view.text(), 500);
  const code = view.text().replace(/^https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=[A-Z0-9-]+/, '');
  view.unmount();
  if (!code) return null;
  const page = { location: globalThis.location, document: { referrer }, URL };
  page.window = page;
  vm.runInNewContext(code, page);
  return page.dataLayer.map((args) => Array.from(args));
}

const settings = (sent) => sent.find((call) => call[0] === 'config')[2];

test('the address in a stop-emails link is never handed to Google', async () => {
  const sent = JSON.stringify(await sentFor(STOP));
  assert.doesNotMatch(sent, /jane|customer\.example/);
  assert.doesNotMatch(sent, /abc123/);
});

test('nor is it when the visitor goes on to another page', async () => {
  const sent = await sentFor('http://localhost/store?q=camera', STOP);
  assert.doesNotMatch(JSON.stringify(sent), /jane|customer\.example|abc123/);
  assert.equal(settings(sent).page_location, 'http://localhost/store?q=camera');
  assert.equal(settings(sent).page_referrer, 'http://localhost/stop-emails');
});

test('other pages are counted with their address as before', async () => {
  const sent = await sentFor('http://localhost/reset?token=s&t=1&c=2&session_id=3&utm_source=x&e=y', 'https://www.google.com/');
  assert.equal(settings(sent).page_location, 'http://localhost/reset?utm_source=x');
  assert.equal('page_referrer' in settings(sent), false, 'an ordinary referrer is left to Google Analytics');
});

test('staff pages are still not counted', async () => {
  assert.equal(await sentFor('http://localhost/admin/store'), null);
});
