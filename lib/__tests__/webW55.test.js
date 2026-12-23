// The lead finder says when the never-email list fails, and names an email on its way (job W55, findings A-M4 and A-M3).
// The real component runs with stand-in state and a stand-in backend: nothing is called.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';

const nodeRequire = createRequire(import.meta.url);
const ROOT = process.cwd();

function load(file, mocks = {}) {
  const full = path.resolve(ROOT, file);
  const { outputText } = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    fileName: full,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, allowJs: true, esModuleInterop: true },
  });
  const require = (spec) => {
    if (mocks[spec]) return { __esModule: true, ...mocks[spec] };
    if (!spec.startsWith('.') && !spec.startsWith('@/')) return nodeRequire(spec);
    const base = spec.startsWith('@/') ? path.join(ROOT, spec.slice(2)) : path.resolve(path.dirname(full), spec);
    return load(base.endsWith('.js') ? base : `${base}.js`, mocks);
  };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(require, mod, mod.exports);
  return mod.exports;
}

// The component with working state: draw() gives what it shows now, find() its elements.
function mount(file, props, name = 'default') {
  const state = [];
  const effects = [];
  let at = 0;
  const slot = (start) => { const i = at++; if (!(i in state)) state[i] = start(); return i; };
  const react = {
    ...nodeRequire('react'),
    useState: (first) => {
      const i = slot(() => (typeof first === 'function' ? first() : first));
      return [state[i], (next) => { state[i] = typeof next === 'function' ? next(state[i]) : next; }];
    },
    useCallback: (fn) => state[slot(() => fn)],
    useMemo: (make) => { at++; return make(); },
    useEffect: (run, deps) => { const i = slot(() => null); if (!state[i]?.every((d, n) => d === deps[n])) { state[i] = deps; effects.push(run); } },
  };
  const Component = load(file, { react })[name];
  const draw = () => { at = 0; const tree = Component(props); effects.splice(0).forEach((run) => run()); return tree; };
  const walk = (node, out = []) => {
    if (Array.isArray(node)) node.forEach((n) => walk(n, out));
    else if (node?.props) { out.push(node); walk(node.props.children, out); }
    return out;
  };
  const text = (node) => (Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : ['string', 'number'].includes(typeof node) ? String(node) : '');
  return { text: () => text(draw()), of: text, all: (type) => walk(draw()).filter((n) => n.type === type), find: (type, words = '') => walk(draw()).find((n) => n.type === type && text(n).includes(words)) };
}
const settle = () => new Promise((resolve) => { setTimeout(resolve, 5); });


const LIST = [{ id: 1, value: 'old@example.com', reason: 'unsubscribed' }];

// The settings screen. `fails` names the calls the backend refuses ("GET" the list, "POST" an address).
async function settings(fails) {
  globalThis.fetch = async (url, { method }) => {
    if (!url.endsWith('/suppressions')) return { ok: true, json: async () => ({ settings: {}, can_change: true }) };
    return fails.has(method)
      ? { ok: false, json: async () => ({ detail: 'Backend down.' }) }
      : { ok: true, json: async () => ({ suppressions: LIST }) };
  };
  const page = mount('components/AdminLeadFinder.js', {}, 'LeadFinderSettings');
  const show = async () => { for (let i = 0; i < 3; i += 1) { page.text(); await settle(); } return page.text(); };
  await show();
  const box = () => page.all('input').find((n) => n.props.placeholder?.startsWith('name@business')).props;
  return { page, show, box };
}

test('a failed load of the list says so and does not say nobody is on it', async () => {
  const { page, show } = await settings(new Set(['GET']));
  assert.match(await show(), /could not be loaded: Backend down\./);
  assert.doesNotMatch(page.text(), /Nobody yet/);
});

test('a failed add says so and keeps the address; a good one clears the message', async () => {
  const fails = new Set(['POST']);
  const { page, show, box } = await settings(fails);
  box().onChange({ target: { value: 'new@example.com' } });
  await page.find('button', 'Add').props.onClick()?.catch?.(() => {});
  assert.match(await show(), /new@example\.com was not added: Backend down\./);
  assert.equal(page.find('p', 'was not added').props.role, 'alert');
  assert.equal(box().value, 'new@example.com');
  assert.match(page.text(), /old@example\.com/);

  fails.clear();
  await page.find('button', 'Add').props.onClick();
  assert.doesNotMatch(await show(), /was not added/);
  assert.equal(box().value, '');
});

test('an email on its way has a label in the list', async () => {
  const row = { id: 1, status: 'sending', subject: 'Hello', company: 'ACME', to_email: 'a@example.com' };
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ messages: [row] }) });
  const page = mount('components/AdminLeadFinder.js', {}, 'LeadFinderEmails');
  page.text();
  await settle();
  assert.match(page.of(page.find('tr', 'ACME')), /Sending, not confirmed yet/);
});
