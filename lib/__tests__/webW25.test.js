// The sign-up page loads a new verification question after a failed try and before the old one ends (job W25).
// The real page runs on a small stand-in for React, with a pretend clock and no network.
import assert from 'node:assert';
import fs from 'node:fs';
import { afterEach, test } from 'node:test';
import ts from 'typescript';

const { outputText } = ts.transpileModule(fs.readFileSync('app/account/signup/page.js', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, allowJs: true },
});
const real = { fetch: globalThis.fetch, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now, window: globalThis.window };
afterEach(() => {
  Object.assign(globalThis, { fetch: real.fetch, setTimeout: real.setTimeout, clearTimeout: real.clearTimeout, window: real.window });
  Date.now = real.now;
});

// signups: answers to the sign-up, [status, body] or 'down'. page.broken makes the question fail to load.
async function open(signups = [], broken = false) {
  const page = { broken, asked: 0, sent: [], went: [], clock: 1000000 };
  const slots = [];
  const timers = new Map();
  let at = 0;
  let effects = [];
  let changed = false;
  const same = (a, b) => a && b && a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
  const slot = (make) => { const i = at++; if (!(i in slots)) slots[i] = make(); return slots[i]; };
  const react = {
    useState(first) {
      const s = slot(() => ({ value: first }));
      return [s.value, (next) => { const v = typeof next === 'function' ? next(s.value) : next; if (!Object.is(v, s.value)) { s.value = v; changed = true; } }];
    },
    useRef: (first) => slot(() => ({ current: first })),
    useCallback(fn, deps) { const s = slot(() => ({})); if (!same(s.deps, deps)) Object.assign(s, { fn, deps }); return s.fn; },
    useEffect(run, deps) { const s = slot(() => ({})); if (!same(s.deps, deps)) { s.deps = deps; effects.push(() => { s.undo?.(); s.undo = run(); }); } },
  };
  const jsx = (type, props) => ({ type, props });
  const router = { push: (to) => page.went.push(to), refresh() {} };
  const stand = {
    react, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' }, 'next/navigation': { useRouter: () => router },
    '@/lib/customerTopics': { CUSTOMER_INDUSTRIES: [], CUSTOMER_ROLES: [], EMAIL_TOPICS: [], toggleTopic() {} },
    '@/lib/safeNext': { safeNextPath: () => '/account' },
  };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', outputText)((name) => stand[name] || {}, mod, mod.exports);

  const all = (node) => (Array.isArray(node) ? node.flatMap(all) : node?.props ? [node, ...all(node.props.children)] : []);
  const text = (node) => (Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : typeof node === 'string' ? node : '');
  let nodes;
  const render = () => {
    do { changed = false; at = 0; effects = []; nodes = all(mod.exports.default()); effects.forEach((run) => run()); } while (changed);
  };
  page.settle = async () => { for (let i = 0; i < 3; i += 1) { await new Promise((done) => { real.setTimeout(done, 2); }); render(); } };
  const label = () => nodes.findIndex((n) => n.type === 'label' && /What is|Loading/.test(text(n)));
  const input = () => nodes.slice(label()).find((n) => n.type === 'input').props;
  page.question = () => text(nodes[label()]);
  page.answer = (value) => { if (value !== undefined) { input().onChange({ target: { value } }); render(); } return input().value; };
  page.error = () => text(nodes.find((n) => n.props.role === 'alert'));
  page.submit = async () => { nodes.find((n) => n.type === 'form').props.onSubmit({ preventDefault() {} }); render(); await page.settle(); };
  page.wait = async (ms, asleep = false) => {
    page.clock += ms;
    for (const [id, t] of [...timers]) if (!asleep && t.due <= page.clock) { timers.delete(id); t.run(); }
    await page.settle();
  };

  let ids = 0;
  Date.now = () => page.clock;
  globalThis.window = { location: { search: '' } };
  globalThis.setTimeout = (run, ms) => { ids += 1; timers.set(ids, { run, due: page.clock + ms }); return ids; };
  globalThis.clearTimeout = (id) => timers.delete(id);
  globalThis.fetch = async (url, options) => {
    if (url === '/api/customer/captcha') {
      page.asked += 1;
      if (page.broken) return { ok: false, json: async () => ({ error: 'no' }) };
      const n = page.asked;
      return { ok: true, json: async () => ({ question: `${n} + 1`, token: `t${n}` }) };
    }
    page.sent.push(JSON.parse(options.body));
    const answer = signups.shift();
    if (answer === 'down') throw new Error('no network');
    return { ok: answer[0] < 400, json: async () => answer[1] };
  };
  render();
  await page.settle();
  await page.wait(0);
  return page;
}

for (const [name, answer, says] of [
  ['a wrong answer', [400, { error: 'Incorrect answer.' }], /Incorrect answer/],
  ['an email already used', [409, { error: 'Already exists.' }], /Already exists/],
  ['no reply', 'down', /Unable to reach/],
]) {
  test(`${name}: the reason stays, a new question loads and the old answer goes`, async () => {
    const page = await open([answer, [200, {}]]);
    assert.strictEqual(page.question(), 'What is 1 + 1?');
    page.answer('9');
    await page.submit();
    assert.match(page.error(), says);
    assert.strictEqual(page.question(), 'What is 2 + 1?');
    assert.strictEqual(page.answer(), '');
    page.answer('3');
    await page.submit();
    assert.deepStrictEqual(page.sent.map((s) => [s.captcha_token, s.captcha_answer]), [['t1', '9'], ['t2', '3']]);
    assert.deepStrictEqual(page.went, ['/account']);
  });
}

test('a new question loads before the 5 minutes end, each time, and not sooner', async () => {
  const page = await open();
  await page.wait(280 * 1000);
  assert.strictEqual(page.asked, 1);
  await page.wait(15 * 1000);
  assert.strictEqual(page.question(), 'What is 2 + 1?');
  await page.wait(295 * 1000);
  assert.strictEqual(page.question(), 'What is 3 + 1?');
});

test('after the computer slept, an old question is replaced and not sent', async () => {
  const page = await open([[200, {}]]);
  page.answer('2');
  await page.wait(3600 * 1000, true);
  await page.submit();
  assert.strictEqual(page.sent.length, 0);
  assert.match(page.error(), /answer the new verification question/);
  assert.strictEqual(page.question(), 'What is 2 + 1?');
  await page.submit();
  assert.strictEqual(page.sent[0].captcha_token, 't2');
});

test('a question that could not be loaded can be loaded again', async () => {
  const page = await open([[200, {}]], true);
  assert.match(page.error(), /Unable to load/);
  await page.submit();
  assert.match(page.error(), /Unable to load/);
  page.broken = false;
  await page.submit();
  assert.strictEqual(page.sent.length, 0);
  assert.strictEqual(page.question(), 'What is 3 + 1?');
});

test('a good sign-up sends the question that is shown, once', async () => {
  const page = await open([[200, {}]]);
  page.answer('2');
  await page.submit();
  assert.strictEqual(page.asked, 1);
  assert.deepStrictEqual([page.sent.length, page.sent[0].captcha_token, page.sent[0].captcha_answer], [1, 't1', '2']);
});
