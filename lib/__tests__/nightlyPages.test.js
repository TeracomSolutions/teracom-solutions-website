import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  AREA_ALIASES,
  PRODUCT_CAP,
  SKIPPED_ROLE,
  TARGETS,
  areaFor,
  discoverAdminPages,
  isProductUrl,
  parseSitemap,
  roleSkip,
  sampleProducts,
} from '../../scripts/nightly/pages.mjs';
import { parseShard, pickShard } from '../../scripts/nightly/shard.mjs';
import { jobCounts, resultsFile, summarise } from '../../scripts/nightly/run.mjs';

// The nightly click-through's page lists (Robert, 14 Dec 2026). Nothing here reaches the live sites.

const ORIGIN = 'https://www.teracomsolutions.com.au';

function urlset(paths) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `<url>\n<loc>${ORIGIN}${p}</loc>\n<changefreq>weekly</changefreq>\n</url>`)
    .join('\n')}\n</urlset>`;
}

test('the targets are the two live sites', () => {
  assert.deepEqual(
    TARGETS.map((target) => target.origin),
    ['https://www.teracomsolutions.com.au', 'https://www.luneva.com.au'],
  );
  assert.equal(TARGETS.find((target) => target.key === 'luneva').sampleProducts, false);
});

test('a sitemap gives every address once, decoded', () => {
  const xml = urlset(['/', '/store', '/store', '/search?q=a&amp;b=c']) + '\n';
  const parsed = parseSitemap(xml);
  assert.equal(parsed.kind, 'urlset');
  assert.deepEqual(parsed.urls, [`${ORIGIN}/`, `${ORIGIN}/store`, `${ORIGIN}/search?q=a&b=c`]);
});

test('a sitemap index is told apart, and CDATA addresses are read', () => {
  const xml = `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc><![CDATA[${ORIGIN}/sitemap/0.xml]]></loc></sitemap><sitemap><loc> ${ORIGIN}/sitemap/1.xml </loc></sitemap></sitemapindex>`;
  assert.deepEqual(parseSitemap(xml), { kind: 'index', urls: [`${ORIGIN}/sitemap/0.xml`, `${ORIGIN}/sitemap/1.xml`] });
  assert.deepEqual(parseSitemap(''), { kind: 'urlset', urls: [] });
});

test('product pages are /store/product/<id> only', () => {
  assert.equal(isProductUrl(`${ORIGIN}/store/product/abc-123`), true);
  assert.equal(isProductUrl(`${ORIGIN}/store/cameras`), false);
  assert.equal(isProductUrl(`${ORIGIN}/store/product`), false);
  assert.equal(isProductUrl('not a url'), false);
});

test('product pages are sampled to at most 60, every other page kept in order', () => {
  const products = Array.from({ length: 150 }, (_, i) => `/store/product/p${i}`);
  const urls = parseSitemap(urlset(['/', '/store', ...products, '/contact'])).urls;
  const sample = sampleProducts(urls, PRODUCT_CAP, '2026-12-14');
  assert.equal(PRODUCT_CAP, 60);
  assert.equal(sample.filter(isProductUrl).length, 60);
  assert.deepEqual(sample.filter((url) => !isProductUrl(url)), [`${ORIGIN}/`, `${ORIGIN}/store`, `${ORIGIN}/contact`]);
  assert.deepEqual(sampleProducts(urls, PRODUCT_CAP, '2026-12-14'), sample, 'the same seed gives the same sample');
  assert.notDeepEqual(sampleProducts(urls, PRODUCT_CAP, '2026-12-15'), sample, 'another night gives another spread');
  const few = parseSitemap(urlset(['/', '/store/product/a', '/store/product/b'])).urls;
  assert.deepEqual(sampleProducts(few, PRODUCT_CAP, 'x'), few);
});

test('console pages are listed from the app/admin folder', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nightly-admin-'));
  for (const rel of ['', 'coupons', 'orders/[orderId]', 'website-data/health', 'login', 'forgot-password', 'reset-password']) {
    fs.mkdirSync(path.join(dir, rel), { recursive: true });
    fs.writeFileSync(path.join(dir, rel, 'page.js'), 'export default function Page() {}\n');
  }
  fs.writeFileSync(path.join(dir, 'coupons', 'helper.js'), '');
  assert.deepEqual(discoverAdminPages(dir), [
    { path: '/admin', dynamic: false },
    { path: '/admin/coupons', dynamic: false },
    { path: '/admin/orders/[orderId]', dynamic: true },
    { path: '/admin/website-data/health', dynamic: false },
  ]);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('the real console folder lists every page except sign-in ones', () => {
  const pages = discoverAdminPages('app/admin').map((page) => page.path);
  assert.ok(pages.includes('/admin'));
  assert.ok(pages.includes('/admin/coupons'));
  assert.ok(!pages.includes('/admin/login'));
  assert.ok(pages.length > 30);
});

test('pages under another menu area find it, as the side menu does', () => {
  const nav = fs.readFileSync('components/AdminNav.js', 'utf8');
  for (const [prefix, area] of Object.entries(AREA_ALIASES)) {
    assert.ok(nav.includes(`'${prefix}'`) && nav.includes(`href: '${area}'`), `${prefix} under ${area} is not in components/AdminNav.js`);
  }
  assert.equal(areaFor('/admin/orders/123'), '/admin/sales');
  assert.equal(areaFor('/admin/catalog/merge'), '/admin/suppliers');
  assert.equal(areaFor('/admin/website-data/health'), '/admin/website-data');
  assert.equal(areaFor('/admin'), '/admin');
  assert.equal(areaFor('/admin/about'), null);
});

test('the role-skip rule: pages the operator may not open are skipped, not failed', () => {
  const me = { staff_role: 'operator', permissions: { coupons: 'read', sales: 'none', orders: 'write' } };
  assert.equal(roleSkip({ pathname: '/admin/coupons', me }), false);
  assert.equal(roleSkip({ pathname: '/admin/leads', me }), true, 'no level for leads');
  assert.equal(roleSkip({ pathname: '/admin/sales', me }), false, 'one of the area sections is enough');
  assert.equal(roleSkip({ pathname: '/admin/about', me }), false, 'no section: opened, then judged by what it shows');
  assert.equal(roleSkip({ pathname: '/admin/about', me, status: 403 }), true);
  assert.equal(roleSkip({ pathname: '/admin/backups', me, status: 200, apiStatuses: [200, 403] }), true);
  assert.equal(roleSkip({ pathname: '/admin/backups', me, status: 200, bodyText: 'You do not have access to Backups.' }), true);
  assert.equal(roleSkip({ pathname: '/admin/backups', me, status: 200, apiStatuses: [401] }), false, 'a lost session is a failure');
  assert.equal(roleSkip({ pathname: '/admin/leads', me: { staff_role: 'platform_admin', permissions: null } }), false);
  assert.equal(SKIPPED_ROLE, 'skipped: needs a higher role');
});

test('shards share the pages out evenly, every page once', () => {
  assert.deepEqual(parseShard('2/4'), { index: 2, total: 4 });
  assert.deepEqual(parseShard(''), { index: 1, total: 1 });
  assert.throws(() => parseShard('5/4'), /out of range/);
  assert.throws(() => parseShard('two'), /form/);
  const jobs = Array.from({ length: 10 }, (_, i) => i);
  const shards = [1, 2, 3, 4].map((index) => pickShard(jobs, { index, total: 4 }));
  assert.deepEqual(shards.flat().sort((a, b) => a - b), jobs);
  assert.deepEqual(shards.map((s) => s.length), [3, 3, 2, 2]);
});

test('results are counted and named per shard', () => {
  assert.equal(resultsFile(3), path.join('nightly-results', 'nightly-results-3.json'));
  assert.deepEqual(summarise([{ outcome: 'passed' }, { outcome: 'failed' }, { outcome: 'skipped' }, { outcome: 'passed' }]), {
    checked: 4,
    passed: 2,
    failed: 1,
    skipped: 1,
  });
});

test('every shard records the size of the whole list, so shards that read different sitemaps can be spotted', () => {
  const jobs = [
    { site: 'teracom', url: `${ORIGIN}/` },
    { site: 'teracom', url: `${ORIGIN}/store` },
    { site: 'luneva', url: 'https://www.luneva.com.au/' },
    { site: 'teracom-admin', url: `${ORIGIN}/admin` },
  ];
  assert.deepEqual(jobCounts(jobs), { total: 4, bySite: { teracom: 2, luneva: 1, 'teracom-admin': 1 } });
  assert.notDeepEqual(jobCounts(jobs.filter((job) => job.site !== 'luneva')), jobCounts(jobs), 'a missed sitemap shows as a different list');
  assert.deepEqual(jobCounts([]), { total: 0, bySite: {} });
});
