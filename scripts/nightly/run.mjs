// The nightly click-through of the live websites (Robert, 14 Dec 2026), the same idea as Global's and
// Teracom AI's: open every page, note what is broken, change nothing.
//
//   NIGHTLY_SHARD=2/4 node scripts/nightly/run.mjs
//
// Public pages come from each site's /sitemap.xml (pages.mjs). The console pages are opened signed in as the
// operator-role test login in WEBSITE_NIGHTLY_EMAIL / WEBSITE_NIGHTLY_PASSWORD, through the same
// /api/admin/login call the console's sign-in page makes. Without them, the console pages are recorded as
// skipped. The password is never printed or written to the results.
//
// Read-only: the browser may only make GET, HEAD and OPTIONS requests; anything else a page tries (a form, an
// order, a Server Action, a tracking beacon) is stopped before it leaves, and is not counted as a fault.
//
// For each page: the answer's status (under 400 passes), console errors with the address that failed, /api
// calls that failed, and any error banner on the page. Results go to
// nightly-results/nightly-results-<n>.json, one file per shard; the process exits 1 when a page failed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ADMIN_ORIGIN,
  SKIPPED_ID,
  SKIPPED_ROLE,
  TARGETS,
  discoverAdminPages,
  isProductUrl,
  parseSitemap,
  roleSkip,
  sampleProducts,
} from './pages.mjs';
import { parseShard, pickShard } from './shard.mjs';

const here = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(here), '..', '..');
export const RESULTS_DIR = 'nightly-results';
const PAGE_TIMEOUT_MS = 45000;
const SETTLE_MS = 1500;
const READ_ONLY_METHODS = ['GET', 'HEAD', 'OPTIONS'];
const BANNER_SELECTOR = '[role="alert"], .form-error, .error-banner';
const USER_AGENT = 'TeracomNightlyCheck/1.0 (read-only)';

export function resultsFile(index) {
  return path.join(RESULTS_DIR, `nightly-results-${index}.json`);
}

export function summarise(pages) {
  const count = (outcome) => pages.filter((page) => page.outcome === outcome).length;
  return { checked: pages.length, passed: count('passed'), failed: count('failed'), skipped: count('skipped') };
}

// The size of the whole night's list, per site, written into every shard's results. The shards share the
// list out by position, so if two shards' jobList differ, one of them read a sitemap the other could not
// and pages may have been missed or opened twice.
export function jobCounts(jobs) {
  const bySite = {};
  for (const job of jobs) bySite[job.site] = (bySite[job.site] || 0) + 1;
  return { total: jobs.length, bySite };
}

async function fetchText(url) {
  const answer = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) });
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return answer.text();
}

// Every page address in a site's sitemap, following a sitemap index one level down.
async function sitemapUrls(origin) {
  const first = parseSitemap(await fetchText(`${origin}/sitemap.xml`));
  if (first.kind === 'urlset') return first.urls;
  const urls = [];
  for (const child of first.urls) urls.push(...parseSitemap(await fetchText(child)).urls);
  return [...new Set(urls)];
}

// The same list on every shard (the product sample is seeded with the date), so the shards share it out.
async function buildJobs(seed) {
  const jobs = [];
  const problems = [];
  for (const target of TARGETS) {
    let urls;
    try {
      urls = await sitemapUrls(target.origin);
    } catch (error) {
      problems.push({ site: target.key, url: `${target.origin}/sitemap.xml`, kind: 'sitemap', outcome: 'failed', reason: `sitemap could not be read: ${error.message}` });
      continue;
    }
    const chosen = target.sampleProducts ? sampleProducts(urls, undefined, seed) : urls;
    for (const url of chosen) jobs.push({ site: target.key, url, kind: isProductUrl(url) ? 'product' : 'public' });
  }
  for (const page of discoverAdminPages(path.join(ROOT, 'app', 'admin'))) {
    jobs.push({ site: 'teracom-admin', url: `${ADMIN_ORIGIN}${page.path}`, kind: 'admin', path: page.path, dynamic: page.dynamic });
  }
  return { jobs, problems };
}

// Signs the browser context in with the operator test login. Returns /api/admin/me, or a reason it could not.
async function signIn(context) {
  const email = process.env.WEBSITE_NIGHTLY_EMAIL || '';
  const password = process.env.WEBSITE_NIGHTLY_PASSWORD || '';
  if (!email || !password) return { error: 'no nightly login is set (WEBSITE_NIGHTLY_EMAIL / WEBSITE_NIGHTLY_PASSWORD)' };
  const login = await context.request.post(`${ADMIN_ORIGIN}/api/admin/login`, { data: { email, password }, timeout: PAGE_TIMEOUT_MS });
  const data = await login.json().catch(() => ({}));
  if (!login.ok()) return { error: `sign-in refused (${login.status()}): ${data.error || 'no reason given'}` };
  if (data.mfaRequired) return { error: 'the nightly login has two-factor sign-in on, which the check cannot answer' };
  const me = await context.request.get(`${ADMIN_ORIGIN}/api/admin/me`, { timeout: PAGE_TIMEOUT_MS });
  if (!me.ok()) return { error: `signed in, but /api/admin/me answered ${me.status()}` };
  return { me: await me.json() };
}

async function checkPage(context, job, me) {
  const record = { site: job.site, url: job.url, kind: job.kind, outcome: 'passed', status: null, consoleErrors: [], failedApiCalls: [], errorBanners: [] };
  if (job.kind === 'admin' && roleSkip({ pathname: job.path, me })) return { ...record, outcome: 'skipped', reason: SKIPPED_ROLE };

  const page = await context.newPage();
  const blocked = new Set();
  const apiStatuses = [];
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    record.consoleErrors.push({ text: message.text(), url: message.location()?.url || '' });
  });
  page.on('pageerror', (error) => record.consoleErrors.push({ text: String(error.message || error), url: job.url }));
  page.on('response', (response) => {
    if (!new URL(response.url()).pathname.startsWith('/api/')) return;
    apiStatuses.push(response.status());
    if (response.status() >= 400) record.failedApiCalls.push({ method: response.request().method(), url: response.url(), status: response.status() });
  });
  page.on('requestfailed', (request) => {
    if (blocked.has(request) || !new URL(request.url()).pathname.startsWith('/api/')) return;
    record.failedApiCalls.push({ method: request.method(), url: request.url(), status: null, error: request.failure()?.errorText || 'failed' });
  });
  await page.route('**/*', (route) => {
    const request = route.request();
    if (READ_ONLY_METHODS.includes(request.method())) return route.continue();
    blocked.add(request);
    return route.abort('blockedbyclient');
  });

  try {
    const response = await page.goto(job.url, { waitUntil: 'load', timeout: PAGE_TIMEOUT_MS });
    await page.waitForTimeout(SETTLE_MS);
    record.status = response ? response.status() : null;
    for (const text of await page.locator(BANNER_SELECTOR).filter({ visible: true }).allInnerTexts()) {
      if (text.trim()) record.errorBanners.push(text.trim());
    }
    const bodyText = await page.locator('body').innerText().catch(() => '');
    if (/Application error: a client-side exception/i.test(bodyText)) record.errorBanners.push('Application error: a client-side exception has occurred');

    if (job.kind === 'admin' && roleSkip({ pathname: job.path, me, status: record.status, apiStatuses, bodyText })) {
      return { ...record, outcome: 'skipped', reason: SKIPPED_ROLE };
    }
    const reasons = [];
    if (record.status === null || record.status >= 400) reasons.push(`load answered ${record.status ?? 'nothing'}`);
    if (job.kind === 'admin' && new URL(page.url()).pathname.startsWith('/admin/login')) reasons.push('sent to the sign-in page (session lost)');
    if (record.consoleErrors.length) reasons.push(`${record.consoleErrors.length} console error(s)`);
    if (record.failedApiCalls.length) reasons.push(`${record.failedApiCalls.length} failed /api call(s)`);
    if (record.errorBanners.length) reasons.push(`${record.errorBanners.length} error banner(s)`);
    return reasons.length ? { ...record, outcome: 'failed', reason: reasons.join('; ') } : record;
  } catch (error) {
    return { ...record, outcome: 'failed', reason: `page did not load: ${error.message}` };
  } finally {
    await page.close().catch(() => {});
  }
}

export async function main() {
  const shard = parseShard(process.env.NIGHTLY_SHARD);
  const startedAt = new Date().toISOString();
  const seed = startedAt.slice(0, 10);
  const { jobs, problems } = await buildJobs(seed);
  const mine = pickShard(jobs, shard);
  // Every shard reads the sitemaps itself, so every shard reports a sitemap it could not read: if only one
  // shard missed it, its share of the list differs from the others, and that shard's results say why.
  const pages = [...problems];

  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  try {
    const publicContext = await browser.newContext({ userAgent: USER_AGENT });
    for (const job of mine.filter((item) => item.kind !== 'admin')) pages.push(await checkPage(publicContext, job, null));
    await publicContext.close();

    const adminJobs = mine.filter((item) => item.kind === 'admin');
    const openable = adminJobs.filter((item) => !item.dynamic);
    for (const job of adminJobs.filter((item) => item.dynamic)) pages.push({ site: job.site, url: job.url, kind: job.kind, outcome: 'skipped', reason: SKIPPED_ID });
    if (openable.length) {
      const adminContext = await browser.newContext({ userAgent: USER_AGENT });
      const session = await signIn(adminContext);
      if (session.error) {
        // A missing login skips the console; a refused one is a fault worth seeing in the morning.
        const outcome = /no nightly login/.test(session.error) ? 'skipped' : 'failed';
        for (const job of openable) pages.push({ site: job.site, url: job.url, kind: job.kind, outcome, reason: session.error });
      } else {
        for (const job of openable) pages.push(await checkPage(adminContext, job, session.me));
      }
      await adminContext.close();
    }
  } finally {
    await browser.close();
  }

  const result = { shard: shard.index, total: shard.total, startedAt, finishedAt: new Date().toISOString(), seed, jobList: jobCounts(jobs), summary: summarise(pages), pages };
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  fs.writeFileSync(resultsFile(shard.index), JSON.stringify(result, null, 2) + '\n');
  const { checked, passed, failed, skipped } = result.summary;
  console.log(`Nightly shard ${shard.index}/${shard.total}: ${checked} checked, ${passed} passed, ${failed} failed, ${skipped} skipped. Written to ${resultsFile(shard.index)}`);
  for (const page of pages.filter((item) => item.outcome === 'failed')) console.log(`FAILED ${page.url}: ${page.reason}`);
  return failed === 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === here) {
  main().then(
    (ok) => process.exit(ok ? 0 : 1),
    (error) => {
      console.error(`Nightly check stopped: ${error.message}`);
      process.exit(1);
    },
  );
}
