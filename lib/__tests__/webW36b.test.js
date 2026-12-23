// Words typed in the reply box are not lost when Tera's draft is discarded or lands (job W36, finding B2-M1, first review).
// The real component runs with stand-in state: nothing is called.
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
    useRef: (first) => { const i = slot(() => ({ current: first })); return state[i]; },
    useLayoutEffect: () => {},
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

const table = fs.readFileSync(path.join(ROOT, 'components/AdminLeadsTable.js'), 'utf8');
const reply = (draft) => mount('components/AdminLeadReply.js', { lead: { id: 'l', email: 'a@example.com', inquiry_type: 'general', draft }, onChange() {} });

// What a browser does with a key press: a read-only box takes none.
function type(page, words) {
  const box = page.find('textarea').props;
  if (!box.readOnly) box.onChange({ target: { value: words } });
}

test('Discard and a draft that lands start the box again, so it takes no typing while Tera drafts', () => {
  assert.match(table, /<AdminLeadReply key=\{`\$\{lead\.id\}-\$\{lead\.draft\?\.status\}-\$\{lead\.draft\?\.updated_at\}`\}/);
  const page = reply({ status: 'drafting', draft_text: '' });
  type(page, 'my own words');
  assert.equal(page.find('textarea').props.value, '', 'words the next Discard or Refresh would throw away');
});

test('the box takes typing in every other state it shows in', () => {
  for (const draft of [null, { status: 'ready', draft_text: 'x' }, { status: 'failed', error: 'e' }, { status: 'discarded' }]) {
    const page = reply(draft);
    type(page, 'my own words');
    assert.equal(page.find('textarea').props.value, 'my own words');
  }
});
