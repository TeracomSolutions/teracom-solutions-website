// "Post it" and "Email trade customers" on Store > Specials open Social with the draft already written (A-M1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFile, render } from './helpers/renderComponent.js';

class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// The backend's answer (api/staff_store_promos.py list_promos): the rows are under "promos".
const ROW = {
  product_id: 'p1', sku: 'CAM-1', name: 'Dome camera', published: true, image_url: '/images/cam.jpg', kind: 'special', kind_label: 'Special',
  price_cents: 12950, ends_at: null, normal_price_cents: 19900, status: 'live',
};
const ANSWER = { kinds: { special: 'Special', clearance: 'Clearance' }, promos: [ROW] };

// Opens Social with these address words and returns what the Posting tab is given.
async function posting(searchParams, listSpecials = async () => ANSWER) {
  const { default: Page } = loadFile('app/admin/social/page.js', {
    mocks: {
      'next/headers': { cookies: async () => ({ get: () => ({ value: 'token' }) }) },
      'next/navigation': { redirect: (to) => { throw new Error('went to ' + to); } },
      '@/lib/api/client': { ApiError },
      'lib/api/client.js': { ApiError },
      '@/lib/api/adminSocial': { listSocialAccounts: async () => [], listSocialUpdates: async () => [], getCadence: async () => [] },
      '@/lib/api/adminCustomers': { listCustomers: async () => null },
      '@/lib/api/adminSpecials': { listSpecials },
    },
  });
  const view = render(await Page({ searchParams: Promise.resolve(searchParams) }));
  return { view, props: view.find('AdminTabs').props.tabs.find((t) => t.key === 'posting').content.props };
}

test('Post it opens a filled post for that special', async () => {
  const { initialDraft: draft } = (await posting({ special: 'p1' })).props;
  assert.match(draft.title, /Hot special: Dome camera/);
  assert.match(draft.text, /now \$129\.50 inc GST \(was \$199\.00\)/);
  assert.match(draft.link_url, /\/store\/product\/p1$/);
});

test('Email trade customers opens a filled email', async () => {
  const { initialDraft: draft } = (await posting({ specials: 'email' })).props;
  assert.match(draft.text, /Dome camera: \$129\.50 inc GST/);
  assert.deepEqual([draft.channels, draft.audienceMode], [['email'], 'trade']);
});

test('specials that did not load are said, and a lost session goes to sign in', async () => {
  const fails = (status) => async () => { throw new ApiError('Refused', status); };
  const { props, view } = await posting({ special: 'p1' }, fails(500));
  assert.equal(props.initialDraft, null);
  assert.match(view.textOf(view.find((n) => n.props.role === 'alert')), /specials could not be loaded/);
  await assert.rejects(posting({ special: 'p1' }, fails(401)), /went to \/admin\/login/);
});

test('without either button the page opens empty, as before', async () => {
  const { props, view } = await posting({}, async () => { throw new Error('not asked for'); });
  assert.equal(props.initialDraft, null);
  assert.equal(view.find((n) => n.props.role === 'alert'), null);
});
