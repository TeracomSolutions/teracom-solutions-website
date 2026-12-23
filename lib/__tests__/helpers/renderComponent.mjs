// Test helper: runs the site's real client components in Node, effects included, on a small stand-in
// for the browser page. No new package: JSX is turned into JavaScript by the typescript package.
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

function siteFile(base) {
  return [base, `${base}.js`, path.join(base, 'index.js')].find((f) => path.extname(f) && existsSync(f));
}

registerHooks({
  resolve(specifier, context, next) {
    // Payment is never contacted from a test.
    if (specifier === '@stripe/stripe-js') return { url: 'data:text/javascript,export const loadStripe = () => null;', format: 'module', shortCircuit: true };
    let base = null;
    if (specifier.startsWith('@/')) base = path.join(ROOT, specifier.slice(2));
    else if (specifier.startsWith('.') && context.parentURL?.startsWith('file:') && !context.parentURL.includes('/node_modules/')) {
      base = fileURLToPath(new URL(specifier, context.parentURL));
    } else if (/^next\/(link|image|script|navigation)$/.test(specifier)) base = path.join(ROOT, 'lib/__tests__/helpers/nextStandIn.mjs');
    else if (/^next\/(server|headers|cache)$/.test(specifier)) return next(`${specifier}.js`, context);
    const file = base && siteFile(base);
    return file ? { url: pathToFileURL(file).href, format: 'module', shortCircuit: true } : next(specifier, context);
  },
  load(url, context, next) {
    if (!url.startsWith(pathToFileURL(path.join(ROOT, 'components')).href) && !url.startsWith(pathToFileURL(path.join(ROOT, 'lib')).href)) {
      return next(url, context);
    }
    if (url.includes('/__tests__/') || !url.endsWith('.js')) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});

class FakeNode {
  constructor(type, name) {
    this.nodeType = type;
    this.nodeName = name;
    this.tagName = name;
    this.namespaceURI = 'http://www.w3.org/1999/xhtml';
    this.childNodes = [];
    this.parentNode = null;
    this.style = {};
    this.attributes = {};
    this.data = '';
    this.ownerDocument = globalThis.document;
  }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes.at(-1) || null; }
  get nodeValue() { return this.data; }
  set nodeValue(text) { this.data = String(text); }
  get textContent() { return this.nodeType === 3 ? this.data : this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(text) {
    if (this.nodeType === 3) { this.data = String(text); return; }
    this.childNodes = [];
    if (text) this.appendChild(globalThis.document.createTextNode(text));
  }
  appendChild(child) { return this.insertBefore(child, null); }
  insertBefore(child, before) {
    child.parentNode?.removeChild(child);
    const at = before ? this.childNodes.indexOf(before) : this.childNodes.length;
    this.childNodes.splice(at, 0, child);
    child.parentNode = this;
    return child;
  }
  removeChild(child) {
    this.childNodes = this.childNodes.filter((c) => c !== child);
    child.parentNode = null;
    return child;
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  removeAttribute(name) { delete this.attributes[name]; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  hasAttribute(name) { return name in this.attributes; }
  get form() { return this.nodeName === 'FORM' ? this : this.parentNode?.form || null; }
  addEventListener(name, handler) { (this.listeners ??= []).push([name, handler]); }
  removeEventListener(name, handler) { this.listeners = this.listeners?.filter((l) => l[0] !== name || l[1] !== handler); }
  dispatch(name) { for (const [n, handler] of this.listeners || []) if (n === name) handler({ type: name, target: this, currentTarget: this }); }
  /** Every element under this one that `match` accepts. */
  all(match) { return this.childNodes.flatMap((c) => [...(match(c) ? [c] : []), ...c.all(match)]); }
}

/** A fake page with this localStorage content and this `fetch`; returns the storage map. */
export function fakeBrowser({ storage = {}, fetch }) {
  const store = new Map(Object.entries(storage));
  const webStorage = (map) => ({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
  const document = new FakeNode(9, '#document');
  globalThis.document = document;
  Object.assign(document, {
    createElement: (name) => new FakeNode(1, name.toUpperCase()),
    createElementNS: (_ns, name) => new FakeNode(1, name),
    createTextNode: (text) => Object.assign(new FakeNode(3, '#text'), { data: String(text) }),
    activeElement: null,
    cookie: '',
    referrer: '',
  });
  document.documentElement = new FakeNode(1, 'HTML');
  globalThis.window = globalThis;
  globalThis.HTMLIFrameElement = class {};
  globalThis.addEventListener ??= () => {};
  globalThis.removeEventListener ??= () => {};
  globalThis.location = { href: 'http://localhost/cart', origin: 'http://localhost', pathname: '/cart', search: '', hash: '' };
  Object.defineProperty(globalThis, 'localStorage', { value: webStorage(store), configurable: true, writable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: webStorage(new Map()), configurable: true, writable: true });
  globalThis.fetch = fetch;
  return store;
}

/** Renders an element into the fake page. `text()` is what the visitor reads. */
export async function render(element) {
  const { createRoot } = await import('react-dom/client');
  const container = globalThis.document.createElement('div');
  const root = createRoot(container);
  root.render(element);
  return { container, text: () => container.textContent, unmount: () => root.unmount() };
}

/** Waits until `check` is true, or gives up after `ms` (the assertion that follows then says what is wrong). */
export async function until(check, ms = 3000) {
  const end = Date.now() + ms;
  while (!check() && Date.now() < end) await new Promise((resolve) => { setTimeout(resolve, 10); });
}
