// The staff assistant chat (job W73, the two older faults in the review of W9). The real page parts run on the same
// small stand-in for React and the browser as webW9.test.js: no network, no microphone and no model.
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, test } from 'node:test';
import ts from 'typescript';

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
    if (text) find('textarea').props.onChange({ target: { value: text } });
    await view.settle();
    find('form').props.onSubmit({ preventDefault() {} });
    await view.settle();
  };
  view.press = async (label) => { all().find((n) => n.props['aria-label'] === label).props.onClick(); await view.settle(); };
  view.tickAutoSend = (checked) => all().find((n) => n.props.type === 'checkbox').props.onChange({ target: { checked } });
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
  const saved = (content) => reply({ messages: [{ role: 'user', content }] });
  globalThis.window = { location: { search: '', pathname: '/admin/assistant' }, SpeechRecognition: Microphone, addEventListener() {}, dispatchEvent() {} };
  globalThis.fetch = (url, options = {}) => {
    if (url === `${CHAT_URL}/chats`) return Promise.resolve(reply({ chats: seen.chats }));
    if (url.startsWith(`${CHAT_URL}/chats/`)) return seen.opening?.(url.split('/').pop()) || Promise.resolve(saved('An old question'));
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
  // From here a picked chat loads until load(id) or load(id, false) is called.
  const waiting = {};
  const slow = () => { seen.opening = (id) => new Promise((resolve) => { waiting[id] = resolve; }); };
  const load = async (id, ok = true) => { waiting[id](ok ? saved(`Words of ${id}`) : reply({ error: `${id} did not open` }, 502)); await view.settle(); };
  return { seen, view, slow, load };
}
async function speaking() {
  const { seen, view } = await desk();
  await view.click('Saved chat');
  await view.click('Speak');
  Microphone.on.hear('set the Gold tier to twelve');
  return { seen, view };
}

afterEach(async () => { for (const view of views.splice(0)) await view.leave(); });

const spoken = 'set the Gold tier to twelve';
const texts = (seen) => seen.sent.map((s) => s.messages.at(-1).content);

// --- Picking a chat, then something else while it loads ---
for (const [how, ok] of [['opens', true], ['fails to open', false]]) {
  test(`New chat stays when the chat picked before it ${how} late`, async () => {
    const { seen, view, slow, load } = await desk();
    slow();
    await view.click('Other chat');
    await view.click('New chat');
    await view.send('A new question');
    await load('other', ok);
    assert.match(view.text(), /A new question/);
    assert.doesNotMatch(view.text(), /Words of other|did not open/);
    seen.answer();
    await view.settle();
    await view.send('And next');
    assert.deepStrictEqual([seen.sent[1].chat_id, seen.sent[1].messages.length], [FIRST, 3]);
  });
}

test('Of two chats picked quickly, the last one picked is shown, whichever loads first', async () => {
  const { seen, view, slow, load } = await desk();
  slow();
  await view.click('Saved chat');
  await view.click('Other chat');
  await load('other');
  await load('saved');
  assert.match(view.text(), /Words of other/);
  await view.send('Next');
  assert.strictEqual(seen.sent[0].chat_id, 'other');
});

test('Going back to the open chat calls off the one still loading', async () => {
  const { view, slow, load } = await desk();
  await view.click('Saved chat');
  slow();
  await view.click('Other chat');
  await view.click('Saved chat');
  await load('other');
  assert.match(view.text(), /An old question/);
});

test('The microphone works in the new chat while the chat picked before it is still loading', async () => {
  const { seen, view, slow, load } = await desk();
  slow();
  await view.click('Other chat');
  await view.click('New chat');
  await view.click('Speak');
  Microphone.on.hear(spoken);
  await load('other');
  await view.click('Done');
  assert.deepStrictEqual(texts(seen), [spoken]);
});

test('Removing the open chat does not call off the chat picked after it', async () => {
  const { view, slow, load } = await desk();
  await view.click('Saved chat');
  window.confirm = () => true;
  slow();
  await view.click('Other chat');
  globalThis.fetch = ((real) => (url, options = {}) => (options.method === 'DELETE' ? Promise.resolve({ ok: true, json: async () => ({}) }) : real(url, options)))(globalThis.fetch);
  await view.press('Remove Saved chat');
  await load('other');
  assert.match(view.text(), /Words of other/);
});

// --- Speaking, then pressing Send by hand ---
test('Words spoken and then sent by hand are sent once, however soon the answer comes', async () => {
  const { seen, view } = await speaking();
  await view.settle();
  await view.send();
  seen.answer();
  await view.settle();
  Microphone.on.stop(); // the pause after the last word
  await view.settle();
  assert.deepStrictEqual(texts(seen), [spoken]);
  assert.match(view.text(), /The answer\./);
});

test('The microphone can be used again after sending by hand', async () => {
  const { seen, view } = await speaking();
  await view.settle();
  await view.send();
  seen.answer();
  await view.settle();
  await view.click('Speak');
  Microphone.on.hear('and Silver to ten');
  await view.click('Done');
  assert.deepStrictEqual(texts(seen), [spoken, 'and Silver to ten']);
});

test('Words spoken before pressing a suggestion are still sent, once', async () => {
  const { seen, view } = await desk();
  await view.click('Speak');
  Microphone.on.hear(spoken);
  await view.click('Set the Gold tier');
  seen.answer();
  await view.settle();
  Microphone.on.stop();
  await view.settle();
  assert.deepStrictEqual(texts(seen), ['Set the Gold tier to 12% on cost.', spoken]);
});

test('With Send when I stop talking off, the microphone still stays open until Done', async () => {
  const { seen, view } = await desk();
  view.tickAutoSend(false);
  await view.settle();
  await view.click('Speak');
  Microphone.on.hear(spoken);
  await view.settle();
  await view.send();
  seen.answer();
  await view.settle();
  assert.match(view.text(), /Done/);
  assert.deepStrictEqual(texts(seen), [spoken]);
});
