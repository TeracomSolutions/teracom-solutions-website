// Which pages the nightly click-through opens (Robert, 14 Dec 2026): every public page in each site's
// /sitemap.xml (Teracom's product pages sampled to at most 60), and every console page under app/admin,
// listed from the folder so a new page is checked the night it ships. Plain functions, no browser and no
// network, so lib/__tests__/nightlyPages.test.js can test them without touching the live sites.
import fs from 'node:fs';
import path from 'node:path';

import { AREA_SECTIONS } from '../../lib/permissionsView.js';

export const TARGETS = [
  { key: 'teracom', origin: 'https://www.teracomsolutions.com.au', sampleProducts: true },
  { key: 'luneva', origin: 'https://www.luneva.com.au', sampleProducts: false },
];
export const ADMIN_ORIGIN = 'https://www.teracomsolutions.com.au';
export const PRODUCT_CAP = 60;
export const SKIPPED_ROLE = 'skipped: needs a higher role';
export const SKIPPED_ID = 'skipped: needs a record id';

// Console pages opened before sign-in, or that change data by being opened: never visited signed in.
const NOT_VISITED = ['/admin/login', '/admin/forgot-password', '/admin/reset-password'];

// Console addresses that sit under another menu area (the match lists in components/AdminNav.js).
export const AREA_ALIASES = {
  '/admin/orders': '/admin/sales',
  '/admin/catalog': '/admin/suppliers',
  '/admin/pricing': '/admin/suppliers',
  '/admin/brands': '/admin/suppliers',
  '/admin/freight': '/admin/suppliers',
  '/admin/review': '/admin/suppliers',
  '/admin/content': '/admin/suppliers',
  '/admin/marketplace': '/admin/suppliers',
  '/admin/specials': '/admin/suppliers',
};

const ENTITIES = [
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&apos;', "'"],
  ['&amp;', '&'],
];

function decode(text) {
  let out = text.trim();
  const cdata = /^<!\[CDATA\[([\s\S]*)\]\]>$/.exec(out);
  if (cdata) return cdata[1].trim();
  for (const [entity, character] of ENTITIES) out = out.split(entity).join(character);
  return out;
}

// The addresses in a sitemap. A sitemap index lists other sitemaps: kind says which it is.
export function parseSitemap(xml) {
  const text = String(xml || '');
  const kind = /<sitemapindex[\s>]/i.test(text) ? 'index' : 'urlset';
  const urls = [];
  const seen = new Set();
  for (const match of text.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)) {
    const url = decode(match[1]);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    urls.push(url);
  }
  return { kind, urls };
}

export function isProductUrl(url) {
  try {
    return /^\/store\/product\/[^/]+\/?$/.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

// A small seeded generator, so a night's sample can be repeated from its seed.
function seeded(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// At most cap product pages, a different spread each night (seed is the date), the rest kept in order.
export function sampleProducts(urls, cap = PRODUCT_CAP, seed = '') {
  const products = urls.filter(isProductUrl);
  if (products.length <= cap) return [...urls];
  const random = seeded(seed);
  const shuffled = [...products];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const keep = new Set(shuffled.slice(0, cap));
  return urls.filter((url) => !isProductUrl(url) || keep.has(url));
}

// Every console page, from the page.js files under appAdminDir. Pages with a [segment] need a record id
// the check does not have; they are listed so the results show them as skipped rather than missing.
export function discoverAdminPages(appAdminDir) {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'page.js') found.push(full);
    }
  };
  walk(appAdminDir);
  return found
    .map((file) => {
      const rel = path.relative(appAdminDir, path.dirname(file)).split(path.sep).join('/');
      const route = rel ? `/admin/${rel}` : '/admin';
      return { path: route, dynamic: route.includes('[') };
    })
    .filter((page) => !NOT_VISITED.includes(page.path))
    .sort((a, b) => a.path.localeCompare(b.path));
}

// The menu area a console address belongs to.
export function areaFor(pathname) {
  for (const [prefix, area] of Object.entries(AREA_ALIASES)) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return area;
  }
  if (pathname === '/admin') return '/admin';
  const areas = Object.keys(AREA_SECTIONS).filter((href) => href !== '/admin');
  const hit = areas.filter((href) => pathname === href || pathname.startsWith(`${href}/`)).sort((a, b) => b.length - a.length)[0];
  return hit || null;
}

// The role-skip rule: a page the operator login may not open is "skipped: needs a higher role", not a
// failure. Known before opening from /api/admin/me (an operator with no level for any of the page's
// sections), or seen on the page itself (a 403 answer for the page or one of its console API calls, or the
// page's "You do not have access" notice). A 401 is a lost session, so it stays a failure.
export function roleSkip({ pathname, me, status, apiStatuses = [], bodyText = '' }) {
  if (me && me.staff_role === 'operator') {
    const sections = AREA_SECTIONS[areaFor(pathname)];
    if (sections && !sections.some((key) => (me.permissions || {})[key] && me.permissions[key] !== 'none')) return true;
  }
  if (status === 403) return true;
  if (apiStatuses.some((code) => code === 403)) return true;
  return /you do not have access to/i.test(bodyText);
}
