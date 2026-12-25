// Product merge: only the two products that were previewed can be approved, and the person confirms them by SKU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeFetch, loadFile, render } from './helpers/renderComponent.js';

const product = (id) => ({ id, sku: id.toUpperCase(), name: id, supplier: 'S', cost_cents: 1, price_cents: 2, stock: 1 });

function open(ids, confirmed = true) {
  const { fetch, calls } = fakeFetch((url, options) => {
    if (url.endsWith('/apply')) return { body: {} };
    const { keepId, dropId } = JSON.parse(options.body);
    return { body: { keep: { sku: keepId.toUpperCase() }, drop: { sku: dropId.toUpperCase() } } };
  });
  const asked = [];
  globalThis.fetch = fetch;
  globalThis.window = { confirm: (text) => { asked.push(text); return confirmed; } };
  const { default: AdminProductMerge } = loadFile('components/AdminProductMerge.js', { mocks: { 'next/navigation': { useRouter: () => ({ refresh() {} }) } } });
  const view = render(AdminProductMerge, { groups: [{ identity: 'g', suggested_keep_id: ids[0], products: ids.map(product) }], history: [] });
  const radio = (kind, id) => view.all((n) => n.type === 'input' && n.props.name === `${kind}-g`)[ids.indexOf(id)];
  return { view, radio, asked, applied: () => calls.filter((c) => c.url.endsWith('/apply')).map((c) => c.body), previews: () => calls.filter((c) => c.url.endsWith('/preview')).map((c) => c.body) };
}
const approveOff = (view) => view.button('Approve this merge').props.disabled;

test('changing which one to keep clears the preview, so it must be previewed again', async () => {
  const { view, radio, applied } = open(['a', 'b']);
  await view.click('Preview');
  assert.equal(approveOff(view), false);
  await view.change(radio('keep', 'b'), { checked: true });
  assert.equal(approveOff(view), true);
  assert.doesNotMatch(view.text(), /Keeps SKU/);
  await view.click('Preview');
  await view.click('Approve this merge');
  assert.deepEqual(applied(), [{ keepId: 'b', dropId: 'a' }]);
});

test('approving asks first, naming both SKUs, and No sends nothing', async () => {
  const { view, asked, applied } = open(['a', 'b'], false);
  await view.click('Preview');
  await view.click('Approve this merge');
  assert.equal(asked.length, 1);
  assert.match(asked[0], /Merge SKU B into SKU A\?/);
  assert.deepEqual(applied(), []);
});

test('with more than two products the person chooses which one is merged in', async () => {
  const { view, radio, previews, applied } = open(['a', 'b', 'c']);
  assert.equal(view.button('Preview').props.disabled, true, 'nothing is chosen for them');
  await view.change(radio('drop', 'c'), { checked: true });
  await view.click('Preview');
  assert.deepEqual(previews(), [{ keepId: 'a', dropId: 'c' }]);
  await view.change(radio('drop', 'b'), { checked: true });
  assert.equal(approveOff(view), true, 'a new choice needs a new preview');
  await view.click('Preview');
  await view.click('Approve this merge');
  assert.deepEqual(applied(), [{ keepId: 'a', dropId: 'b' }]);
});

test('one product cannot be both kept and merged in', async () => {
  const { view, radio } = open(['a', 'b', 'c']);
  assert.equal(radio('drop', 'a').props.disabled, true);
  await view.change(radio('drop', 'b'), { checked: true });
  await view.change(radio('keep', 'b'), { checked: true });
  assert.equal(view.button('Preview').props.disabled, true);
});
