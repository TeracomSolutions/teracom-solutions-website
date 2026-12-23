// Runs a real component or page file in the plain Node test runner, so a test can press its buttons.
// No browser and no new dependency: the file is turned into plain JavaScript with TypeScript (already a dev
// dependency), React's hooks are a small stand-in, and every other component is a named placeholder unless the
// test asks for the real one with `real`. Not a test itself.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const nodeRequire = createRequire(import.meta.url);
const FRAGMENT = Symbol('fragment');

let current = null; // the component instance being rendered

function useState(initial) {
  const { hooks, view } = current;
  const i = current.at++;
  if (!hooks[i]) {
    const hook = { value: typeof initial === 'function' ? initial() : initial };
    hook.set = (next) => {
      const value = typeof next === 'function' ? next(hook.value) : next;
      if (!Object.is(value, hook.value)) { hook.value = value; view.dirty = true; }
    };
    hooks[i] = hook;
  }
  return [hooks[i].value, hooks[i].set];
}

const changed = (a, b) => !a || !b || a.length !== b.length || a.some((v, i) => !Object.is(v, b[i]));

function useEffect(run, deps) {
  const { hooks, view } = current;
  const i = current.at++;
  const old = hooks[i];
  if (!old || changed(old.deps, deps)) {
    const hook = { deps, stop: old?.stop, effect: true };
    hooks[i] = hook;
    view.effects.push(() => { if (typeof hook.stop === 'function') hook.stop(); hook.stop = run(); });
  }
}

function useMemo(make, deps) {
  const { hooks } = current;
  const i = current.at++;
  if (!hooks[i] || changed(hooks[i].deps, deps)) hooks[i] = { deps, value: make() };
  return hooks[i].value;
}

const react = {
  __esModule: true, useState, useEffect, useLayoutEffect: useEffect, useMemo, Fragment: FRAGMENT,
  useCallback: (fn, deps) => useMemo(() => fn, deps),
  useRef: (initial) => useState(() => ({ current: initial }))[0],
};
const jsx = (type, props, key) => ({ element: true, type, props: props || {}, key });
const jsxRuntime = { __esModule: true, jsx, jsxs: jsx, Fragment: FRAGMENT };

function placeholder(name) {
  return new Proxy({ __esModule: true }, {
    get: (target, key) => (key === '__esModule' ? true : key === 'then' ? undefined : (key === 'default' ? name : String(key))),
  });
}

function resolveFile(spec, from) {
  const base = spec.startsWith('@/') ? path.join(ROOT, spec.slice(2)) : path.resolve(path.dirname(from), spec);
  const found = [base, base + '.js', base + '.json', path.join(base, 'index.js')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
  if (!found) throw new Error(`Cannot find ${spec} from ${from}`);
  return found;
}

/** Loads one source file. mocks: { 'specifier or repo path': exports }; real: component names to load for real. */
export function loadFile(file, { mocks = {}, real = [] } = {}) {
  const cache = new Map();
  function load(full) {
    if (cache.has(full)) return cache.get(full).exports;
    const mod = { exports: {} };
    cache.set(full, mod);
    const source = fs.readFileSync(full, 'utf8');
    if (full.endsWith('.json')) { mod.exports = { __esModule: true, default: JSON.parse(source) }; return mod.exports; }
    const { outputText } = ts.transpileModule(source, {
      fileName: full,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, allowJs: true, esModuleInterop: true },
    });
    const require = (spec) => {
      if (mocks[spec]) return { __esModule: true, ...mocks[spec] };
      if (spec === 'react') return react;
      if (spec === 'react/jsx-runtime') return jsxRuntime;
      if (!spec.startsWith('.') && !spec.startsWith('@/')) {
        if (spec === 'next/link') return placeholder('a');
        if (spec === 'lucide-react' || spec.startsWith('next/')) return placeholder(spec);
        return nodeRequire(spec);
      }
      const target = resolveFile(spec, full);
      const rel = path.relative(ROOT, target);
      if (mocks[rel]) return { __esModule: true, ...mocks[rel] };
      const name = path.basename(target, '.js');
      if (rel.startsWith('components' + path.sep) && !real.includes(name)) return placeholder(name);
      return load(target);
    };
    new Function('require', 'module', 'exports', outputText)(require, mod, mod.exports);
    return mod.exports;
  }
  return load(path.join(ROOT, file));
}

const list = (children) => (Array.isArray(children) ? children.flatMap(list) : [children]);

/** Renders an element (or a component with props) and returns a view the test can read and press. */
export function render(type, props = {}) {
  const root = type && type.element ? type : jsx(type, props);
  const view = { dirty: false, effects: [], instances: new Map(), tree: [] };

  function walk(node, where, seen) {
    if (node === null || node === undefined || typeof node === 'boolean') return [];
    if (typeof node === 'string' || typeof node === 'number') return [String(node)];
    if (Array.isArray(node)) return node.flatMap((child, i) => walk(child, `${where}/${child?.key ?? i}`, seen));
    if (!node.element) throw new Error('This cannot be rendered: ' + JSON.stringify(node));
    if (node.type === FRAGMENT) return walk(node.props.children, where + '/f', seen);
    if (typeof node.type === 'function') {
      const id = `${where}<${node.type.name}:${node.key ?? ''}>`;
      seen.add(id);
      let instance = view.instances.get(id);
      if (!instance) { instance = { hooks: [], view }; view.instances.set(id, instance); }
      instance.at = 0;
      const outer = current;
      current = instance;
      let out;
      try { out = node.type(node.props); } finally { current = outer; }
      return walk(out, id, seen);
    }
    return [{ type: node.type, props: node.props, children: walk(node.props.children, `${where}/${String(node.type)}`, seen) }];
  }

  function paint() {
    for (let i = 0; i < 50; i += 1) {
      view.dirty = false;
      const seen = new Set();
      view.tree = walk(root, '', seen);
      for (const [id, instance] of view.instances) {
        if (seen.has(id)) continue;
        for (const hook of instance.hooks) if (hook?.effect && typeof hook.stop === 'function') hook.stop();
        view.instances.delete(id);
      }
      view.effects.splice(0).forEach((run) => run());
      if (!view.dirty) return;
    }
    throw new Error('The component never stops rendering.');
  }

  const textOf = (node) => (typeof node === 'string' ? node : node.children.map(textOf).join(''));
  const all = (nodes = view.tree) => nodes.flatMap((n) => (typeof n === 'string' ? [] : [n, ...all(n.children)]));

  view.settle = async () => {
    for (let i = 0; i < 10; i += 1) {
      await new Promise((done) => { setImmediate(done); });
      if (view.dirty) paint();
    }
  };
  view.text = () => view.tree.map(textOf).join('');
  view.all = (match) => all().filter((n) => (typeof match === 'function' ? match(n) : n.type === match));
  view.find = (match) => view.all(match)[0] || null;
  view.button = (label) => view.find((n) => n.type === 'button' && textOf(n).trim() === label);
  view.textOf = textOf;
  const event = (extra) => ({ preventDefault() {}, ...extra });
  view.click = async (label) => {
    const node = typeof label === 'string' ? view.button(label) : label;
    if (!node) throw new Error(`There is no button "${label}". The screen says: ${view.text()}`);
    if (node.props.disabled) throw new Error(`The button "${textOf(node)}" is switched off.`);
    const done = node.props.onClick(event());
    await view.settle();
    await done;
    await view.settle();
  };
  view.change = async (node, target) => { node.props.onChange(event({ target: { name: node.props.name, type: node.props.type, ...target } })); await view.settle(); };
  view.submit = async (node) => { const done = node.props.onSubmit(event()); await view.settle(); await done; await view.settle(); };

  paint();
  return view;
}

/** A stand-in for fetch: answer(url, options) returns { status, body }, or a promise of it. Every call is kept. */
export function fakeFetch(answer) {
  const calls = [];
  const fetch = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET', body: options.body ? JSON.parse(options.body) : undefined });
    const { status = 200, body = {} } = (await answer(String(url), options)) || {};
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
  return { fetch, calls };
}
