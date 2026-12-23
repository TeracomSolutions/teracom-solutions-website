// The staff assistant chat (job W9, findings A2-H2, A2-H3 and A2-M10). The real page parts run on a small
// stand-in for React and the browser: no network, no microphone and no model.
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, test } from 'node:test';
import ts from 'typescript';

import { forSend } from '../attachments.js';

const nodeRequire = createRequire(import.meta.url); // for packages, such as zod
const ROOT = process.cwd();
const REAL = ['AdminAssistantWorkspace', 'AdminAssistantChat'];
const CHAT_URL = '/api/admin/assistant';

let current = null; // the part being drawn
const changed = (a, b) => !a || !b || a.some((v, i) => !Object.is(v, b[i]));
function slot(make) {
  const i = current.at++;
  if (!current.hooks[i]) current.hooks[i] = make();
  return current.hooks[i];
}
function useState(initial) {
  const { view } = current;
  const hook = slot(() => ({ value: initial }));
  hook.set ||= (next) => { hook.value = typeof next === 'function' ? next(hook.value) : next; view.dirty = true; };
  return [hook.value, hook.set];
}
function useEffect(run, deps) {
  const hook = slot(() => ({ effect: true }));
  if (hook.deps && !changed(hook.deps, deps)) return;
  hook.deps = deps;
  current.view.effects.push(() => { hook.stop?.(); hook.stop = run(); });
}
const react = { __esModule: true, useState, useEffect, useCallback: (fn) => slot(() => fn), useRef: (value) => slot(() => ({ current: value })) };
const jsx = (type, props, key) => ({ type, props: props || {}, key });
const named = (fallback) => new Proxy({ __esModule: true }, { get: (_, key) => (key === '__esModule' ? true : key === 'default' ? fallback : String(key)) });
function loadFile(file, mocks = {}) {
  const cache = {};
  function load(full) {
    if (cache[full]) return cache[full].exports;
    const mod = cache[full] = { exports: {} };
    const { outputText } = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
      fileName: full,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, allowJs: true, esModuleInterop: true },
    });
    const require = (spec) => {
      if (mocks[spec]) return { __esModule: true, ...mocks[spec] };
      if (spec === 'react') return react;
      if (spec === 'react/jsx-runtime') return { __esModule: true, jsx, jsxs: jsx, Fragment: 'fragment' };
      if (spec === 'lucide-react') return named(spec);
      if (!spec.startsWith('.') && !spec.startsWith('@/')) return nodeRequire(spec);
      const base = spec.startsWith('@/') ? path.join(ROOT, spec.slice(2)) : path.resolve(path.dirname(full), spec);
      const name = path.basename(base, '.js');
      if (base.includes(`${path.sep}components${path.sep}`) && !REAL.includes(name)) return named(name);
      return load(fs.existsSync(base) && fs.statSync(base).isFile() ? base : `${base}.js`);
    };
    new Function('require', 'module', 'exports', outputText)(require, mod, mod.exports);
    return mod.exports;
  }
  return load(path.join(ROOT, file));
}

function render(type, props = {}) {
  const view = { dirty: false, effects: [], parts: new Map(), tree: [] };
  let shown = true;
  function walk(node, where, seen) {
    if (node === null || node === undefined || typeof node === 'boolean') return [];
    if (typeof node === 'string' || typeof node === 'number') return [String(node)];
    if (Array.isArray(node)) return node.flatMap((child, i) => walk(child, `${where}/${child?.key ?? i}`, seen));
    const id = `${where}<${node.type.name || node.type}:${node.key ?? ''}>`;
    if (typeof node.type !== 'function') return [{ ...node, children: walk(node.props.children, id, seen) }];
    seen.add(id);
    if (!view.parts.has(id)) view.parts.set(id, { hooks: [], view });
    const outer = current;
    current = Object.assign(view.parts.get(id), { at: 0 });
    try { return walk(node.type(node.props), id, seen); } finally { current = outer; }
  }
  function paint() {
    do {
      view.dirty = false;
      const seen = new Set();
      view.tree = shown ? walk(jsx(type, props), '', seen) : [];
      for (const [id, part] of view.parts) if (!seen.has(id)) { part.hooks.forEach((hook) => hook.stop?.()); view.parts.delete(id); }
      view.effects.splice(0).forEach((run) => run());
    } while (view.dirty);
  }
  const textOf = (node) => (typeof node === 'string' ? node : node.props.text ?? node.children.map(textOf).join(''));
  const all = (nodes = view.tree) => nodes.flatMap((n) => (typeof n === 'string' ? [] : [n, ...all(n.children)]));
  const find = (type) => all().find((n) => n.type === type);
  view.settle = async () => {
    for (let i = 0; i < 12; i += 1) {
      await new Promise((done) => { setTimeout(done, 1); });
      if (view.dirty) paint();
    }
  };
  view.text = () => view.tree.map(textOf).join('');
  view.titles = () => all().filter((n) => n.props.className === 'admin-assistant-chat-title').map(textOf);
  view.click = async (label, nth = 0) => {
    const node = all().filter((n) => n.type === 'button' && textOf(n).trim().startsWith(label))[nth];
    assert.ok(node && !node.props.disabled, `No button "${label}" to press. The screen says: ${view.text()}`);
    node.props.onClick();
    await view.settle();
  };
  view.send = async (text) => {
    find('textarea').props.onChange({ target: { value: text } });
    await view.settle();
    find('form').props.onSubmit({ preventDefault() {} });
    await view.settle();
  };
  view.leave = async () => { shown = false; paint(); await view.settle(); };
  paint();
  return view;
}

class Microphone {
  start() { Microphone.on = this; }
  hear(words) { this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: words }], { isFinal: true })] }); }
  // A browser hands over the last words and ends a moment after stop().
  stop() { setImmediate(() => this.onend?.()); }
}

const FIRST = 'aaaaaaaa-0000-4000-8000-000000000001';
const views = [];

async function desk() {
  const seen = { sent: [], chats: [{ id: 'saved', title: 'Saved chat' }, { id: 'other', title: 'Other chat' }] };
  const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
  globalThis.window = { location: { search: '', pathname: '/admin/assistant' }, SpeechRecognition: Microphone, addEventListener() {}, dispatchEvent() {} };
  globalThis.fetch = (url, options = {}) => {
    if (url === `${CHAT_URL}/chats`) return Promise.resolve(reply({ chats: seen.chats }));
    if (url.startsWith(`${CHAT_URL}/chats/`)) return seen.opening || Promise.resolve(reply({ messages: [{ role: 'user', content: 'An old question' }] }));
    if (url !== CHAT_URL) return Promise.resolve(reply({}, 404));
    seen.sent.push(JSON.parse(options.body));
    // The backend carries on and saves the chat whether or not the page is still waiting.
    return new Promise((resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      seen.answer = (body = { reply: 'The answer.', chat_id: FIRST, chat_title: 'First question' }, status = 200) => {
        if (!seen.chats.some((c) => c.id === FIRST)) seen.chats = [{ id: FIRST, title: 'First question' }, ...seen.chats];
        resolve(reply(body, status));
      };
    });
  };
  const view = render(loadFile('components/AdminAssistantWorkspace.js').default);
  views.push(view);
  await view.settle();
  return { seen, view };
}
async function speaking() {
  const { seen, view } = await desk();
  await view.click('Saved chat');
  await view.click('Speak');
  Microphone.on.hear('set the Gold tier to twelve');
  return { seen, view };
}

afterEach(async () => { for (const view of views.splice(0)) await view.leave(); });

// --- A2-H2: leaving while speaking ---
for (const [how, leave] of [
  ['New chat', (view) => view.click('New chat')],
  ['New chat below the box', (view) => view.click('New chat', 1)],
  ['Leaving the page', (view) => view.leave()],
]) {
  test(`${how} while speaking sends nothing`, async () => {
    const { seen, view } = await speaking();
    await leave(view);
    assert.deepStrictEqual(seen.sent, []);
  });
}

test('Opening another chat while speaking sends nothing, and the microphone stops at once', async () => {
  const { seen, view } = await speaking();
  seen.opening = new Promise(() => {}); // still loading
  await view.click('Other chat');
  assert.strictEqual(Microphone.on.onresult, null);
  assert.deepStrictEqual(seen.sent, []);
});

test('Finishing speaking still sends the words', async () => {
  const { seen, view } = await speaking();
  await view.click('Done');
  assert.strictEqual(seen.sent[0].messages.at(-1).content, 'set the Gold tier to twelve');
});

// --- A2-H3: a long earlier reply ---
const LONG = 'Page. '.repeat(2000);
function route(sent) {
  return loadFile('app/api/admin/assistant/route.js', {
    'next/server': { NextResponse: { json: (body, init = {}) => ({ body, status: init.status || 200 }) } },
    '@/lib/adminApi': { withAdminSession: (handler) => (body) => handler({ req: { json: async () => body }, token: 't' }) },
    '@/lib/api/adminAssistant': { assistantChat: async (token, messages) => { sent.push(messages); return { reply: 'ok' }; } },
  }).POST;
}

test('A chat holding a reply over the limit still sends the next message', async () => {
  const sent = [];
  const messages = forSend([{ role: 'user', content: 'All pages' }, { role: 'assistant', content: LONG }, { role: 'user', content: 'Thanks' }]);
  assert.strictEqual((await route(sent)({ messages })).status, 200);
  assert.strictEqual(sent[0][1].content.length, 8000);
  assert.match(sent[0][1].content, /^Page\. .*\[Shortened: the rest of this earlier message is not included\.\]$/);
  assert.strictEqual(sent[0][2].content, 'Thanks');
});

test('A new message over the limit is refused with the reason, not cut', async () => {
  const sent = [];
  const messages = forSend([{ role: 'user', content: LONG }]);
  const answer = await route(sent)({ messages });
  assert.strictEqual(answer.status, 400);
  assert.match(answer.body.error, /too long\. Keep it under 8,000 characters/);
  assert.strictEqual((await route(sent)({ messages: [] })).body.error, 'Type a message first.');
  assert.deepStrictEqual(sent, []);
});

test('Shortening never leaves half an emoji and never changes the chat on the screen', () => {
  const shown = [{ role: 'assistant', content: 'x' + '\u{1F600}'.repeat(5000) }, { role: 'assistant', content: '\u{1F600}'.repeat(5000) }, { role: 'user', content: 'ok' }];
  for (const { content } of forSend(shown)) assert.ok(content.isWellFormed() && content.length <= 8000);
  assert.strictEqual(shown[1].content.length, 10000);
});

// --- A2-M10: leaving while it answers ---
const LISTED = ['First question', 'Saved chat', 'Other chat'];

for (const [how, leave, shows, answer] of [
  ['for New chat', (view) => view.click('New chat'), /What can I help with/, []],
  ['for another chat', (view) => view.click('Saved chat'), /An old question/, []],
  ['before a failed answer', (view) => view.click('New chat'), /What can I help with/, [{ error: 'No AI provider answered.' }, 502]],
]) {
  test(`Leaving ${how} keeps the chat, listed once, and leaves the screen alone`, async () => {
    const { seen, view } = await desk();
    await view.send('First question');
    await leave(view);
    seen.answer(...answer);
    await view.settle();
    assert.deepStrictEqual(view.titles(), LISTED);
    assert.match(view.text(), shows);
    assert.doesNotMatch(view.text(), /The answer\.|No AI provider/);
    await view.send('Something else');
    assert.notStrictEqual(seen.sent[1].chat_id, FIRST);
  });
}

for (const stop of [false, true]) {
  test(`${stop ? 'After Stop' : 'After an answer'} the next message continues the same chat, listed once`, async () => {
    const { seen, view } = await desk();
    await view.send('First question');
    if (stop) await view.click('Stop');
    seen.answer();
    await view.settle();
    assert.strictEqual(view.text().includes('The answer.'), !stop);
    await view.send('And next');
    assert.strictEqual(seen.sent[1].messages.length, stop ? 1 : 3);
    assert.strictEqual(seen.sent[1].chat_id, FIRST);
    assert.deepStrictEqual(view.titles(), LISTED);
  });
}
