import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { loadFile, render } from './helpers/renderComponent.js';

// Website review H2: "you do not have access" (403) is not "you are signed out" (401).
class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
class Redirected extends Error {}

const NOTICE = 'You are signed in, but you do not have access to this page.';

const base = {
  'next/headers': { cookies: async () => ({ get: () => ({ value: 'token' }) }) },
  'next/navigation': { redirect: (to) => { throw new Redirected(to); }, notFound: () => { throw new Error('not found'); } },
  '@/lib/api/client': { ApiError, backendFetch: async () => { throw new ApiError('Refused', 403); } },
  'lib/api/client.js': { ApiError, backendFetch: async () => { throw new ApiError('Refused', 403); } },
};

// A page's own backend calls (lib/api/*) all answer with this status.
function mocksFor(file, status) {
  const mocks = { ...base };
  const refuse = async () => { throw new ApiError('Insufficient permissions', status); };
  mocks['@/lib/api/client'] = { ApiError, backendFetch: refuse };
  const source = fs.readFileSync(file, 'utf8');
  for (const [, names, spec] of source.matchAll(/import \{([^}]*)\} from '(@\/lib\/api\/[^']+)'/g)) {
    if (spec === '@/lib/api/client') continue;
    mocks[spec] = Object.fromEntries(names.split(',').map((n) => n.trim()).filter(Boolean).map((n) => [n, refuse]));
  }
  if (mocks['@/lib/api/adminTime']) mocks['@/lib/api/adminTime'].zoneFor = async () => 'Australia/Melbourne';
  return mocks;
}

function pageFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? pageFiles(full) : (entry.name === 'page.js' ? [full] : []);
  });
}

// Every page that tells a sign-in problem from another failure, by looking at a caught error.
const PAGES = pageFiles('app/admin').filter((f) => /isSessionError\((err|error)\)/.test(fs.readFileSync(f, 'utf8')));

const ID = '11111111-1111-4111-8111-111111111111';
const params = (file) => ({ id: ID, orderId: ID, supplierId: ID, runId: ID, key: 'monitoring-commissioning', sourceId: 'epson' });

async function open(file, status) {
  const Page = loadFile(file, { mocks: mocksFor(file, status), real: ['AdminNoAccess'] }).default;
  return render(await Page({ params: Promise.resolve(params(file)), searchParams: Promise.resolve({}) }));
}

test('only a 401 is a sign-in problem; a 403 is missing access', () => {
  const page = loadFile('lib/adminPage.js', { mocks: base });
  assert.equal(page.isSessionError(new ApiError('x', 401)), true);
  assert.equal(page.isSessionError(new ApiError('x', 403)), false);
  assert.equal(page.isAccessError(new ApiError('x', 403)), true);
  assert.equal(page.isAccessError(new ApiError('x', 401)), false);
  assert.equal(page.isAccessError(new Error('x')), false);
});

test('there are pages to check', () => assert.ok(PAGES.length >= 45, String(PAGES.length)));

for (const file of PAGES) {
  test(`${file}: no access is said on the page, and a lost session still goes to sign in`, async () => {
    const view = await open(file, 403);
    assert.ok(view.text().includes(NOTICE), view.text());
    assert.ok(view.find('AdminShell'), 'the menu is still there');
    await assert.rejects(open(file, 401), Redirected);
  });
}
