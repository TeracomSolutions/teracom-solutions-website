// A backend that never answers ends in an error, streams are not cut, and the time zone screen says only what
// is true (job W60, findings A-M13 and A-M11). fetch is a stand-in and the clock is moved by hand.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, test } from 'node:test';
import { setImmediate as turn } from 'node:timers/promises';
import ts from 'typescript';

process.env.BACKEND_API_URL = 'https://backend.test';
const { ApiError, backendFetch } = await import('../api/client.js');
const { streamTera } = await import('../api/support.js');
const nodeRequire = createRequire(import.meta.url);
const React = nodeRequire('react');
const { renderToStaticMarkup } = nodeRequire('react-dom/server');

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const never = () => new Promise(() => {});

function component(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path.resolve(file), 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, allowJs: true, esModuleInterop: true },
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(nodeRequire, mod, mod.exports);
  return mod.exports.default;
}

// What a call has come to after this many seconds: 'waiting', the ApiError, or the answer.
async function after(t, seconds, call) {
  let state = 'waiting';
  call().then((v) => { state = v; }, (e) => { state = e; });
  await turn();
  t.mock.timers.tick(seconds * 1000);
  await turn();
  return state;
}

for (const [name, answer] of [['nothing at all', never], ['a start and no end', async () => ({ ok: true, status: 200, text: never })]]) {
  test(`a read that gets ${name} ends in an error inside a minute`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    globalThis.fetch = answer;
    const got = await after(t, 59, () => backendFetch('/staff/orders', { token: 't' }));
    assert.ok(got instanceof ApiError);
    assert.equal(got.status, 0);
    assert.match(got.message, /did not answer in time/);
  });
}

test('a change is given minutes, then says it may have been made', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  globalThis.fetch = never;
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    assert.equal(await after(t, 240, () => backendFetch('/staff/x', { method })), 'waiting');
    const got = await after(t, 299, () => backendFetch('/staff/x', { method }));
    assert.equal(got.status, 0);
    assert.match(got.message, /may still have been made: check before trying again/);
  }
});

test('a slow read that does answer is not cut', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  globalThis.fetch = () => new Promise((resolve) => { setTimeout(() => resolve(Response.json({ ok: 1 })), 45_000); });
  assert.deepEqual(await after(t, 45, () => backendFetch('/staff/software')), { ok: 1 });
});

test('a read sends no abort signal, so one page still shares its repeated reads', async () => {
  let sent;
  globalThis.fetch = async (url, options) => { sent = options; return Response.json({}); };
  await backendFetch('/x');
  assert.equal('signal' in sent, false);
});

test('the answer and the backend\'s own errors are as before', async () => {
  globalThis.fetch = async () => Response.json({ detail: 'No such order' }, { status: 404 });
  await assert.rejects(backendFetch('/x'), (e) => e.status === 404 && e.message === 'No such order');
  globalThis.fetch = async () => { throw new Error('refused'); };
  await assert.rejects(backendFetch('/x'), (e) => e.status === 0 && e.message === 'Unable to reach the Teracom AI backend.');
});

test('Tera\'s streamed words are not cut, however long they take', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let words;
  globalThis.fetch = async () => new Response(new ReadableStream({ start(c) { words = c; } }));
  const reader = (await streamTera('t', { message: 'hi' })).body.getReader();
  t.mock.timers.tick(20 * 60_000);
  words.enqueue(new TextEncoder().encode('still here'));
  words.close();
  assert.equal(new TextDecoder().decode((await reader.read()).value), 'still here');
  assert.equal((await reader.read()).done, true);
});

test('the time zone screen does not say every page uses the zone', () => {
  const file = 'components/AdminTimeZone.js';
  const html = renderToStaticMarkup(React.createElement(component(file), {
    initial: { zone: 'Australia/Perth', now: '2026-12-23T00:00:00Z', offset: 'UTC+08:00' }, zones: ['Australia/Perth'], common: ['Australia/Perth'],
  }));
  assert.match(html, /Most other dates and times on console pages stay in Melbourne time/);
  assert.doesNotMatch(html + fs.readFileSync(file, 'utf8'), /Every time in the console|Every page/i);
});

test('a console page that fails says so and offers another try; one that waits says it is loading', () => {
  let tried = 0;
  const tree = component('app/admin/error.js')({ error: new Error('secret detail'), retry: () => { tried += 1; } });
  const html = renderToStaticMarkup(tree);
  assert.match(html, /This page could not be loaded/);
  assert.match(html, /href="\/admin"/);
  assert.doesNotMatch(html, /secret detail/);
  const find = (n) => (n?.type === 'button' ? n : [n?.props?.children].flat(9).filter((c) => c?.props).map(find).find(Boolean));
  find(tree).props.onClick();
  assert.equal(tried, 1);
  assert.match(renderToStaticMarkup(React.createElement(component('app/admin/loading.js'))), /role="status"[^>]*>Loading…/);
});
