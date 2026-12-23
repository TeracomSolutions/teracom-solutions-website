// "Try again" on the error page asks the server for the page again.
// Next.js's own error boundary (the installed version) draws the real app/error.js: nothing is called.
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
function mount(file, props) {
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
    useMemo: (make) => { at++; return make(); },
    useEffect: (run) => { const i = slot(() => null); if (!state[i]) { state[i] = true; effects.push(run); } },
  };
  const Component = load(file, { react }).default;
  const draw = () => { at = 0; const tree = Component(props); effects.splice(0).forEach((run) => run()); return tree; };
  const walk = (node, out = []) => {
    if (Array.isArray(node)) node.forEach((n) => walk(n, out));
    else if (node?.props) { out.push(node); walk(node.props.children, out); }
    return out;
  };
  const text = (node) => (Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : ['string', 'number'].includes(typeof node) ? String(node) : '');
  return { text: () => text(draw()), of: text, find: (type, words = '') => walk(draw()).find((n) => n.type === type && text(n).includes(words)) };
}

test('Try again fetches the page again and clears the error', () => {
  const { ErrorBoundaryHandler } = nodeRequire('next/dist/client/components/error-boundary');
  const boundary = new ErrorBoundaryHandler({ pathname: '/shop', errorComponent: 'error-page', children: 'the page' });
  const calls = [];
  boundary.context = { refresh: () => calls.push('refresh') };
  boundary.setState = (next) => { calls.push('clear'); Object.assign(boundary.state, next); };
  boundary.state = { ...boundary.state, error: { thrownValue: new Error('backend down') } };
  const { props } = boundary.render().props.children.at(-1);

  const page = mount('app/error.js', props);
  assert.match(page.text(), /Something went wrong/);
  page.find('button', 'Try again').props.onClick();
  assert.deepEqual(calls, ['refresh', 'clear']);
  assert.equal(boundary.render(), 'the page');
});
