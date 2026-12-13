// Which shop this copy of the website is (Robert, 13 December 2026). Teracom's own site sets nothing
// and is exactly as before. A copy for another business sets NEXT_PUBLIC_STOREFRONT at build time
// (Luneva: luneva); its pages live under app/storefront/<name>/ and the proxy serves them at the
// normal addresses (/shop, /journal and so on). Each business keeps its own keys in its own Coolify
// application: nothing here, and nothing of Teracom's, is shared.

export const STOREFRONTS = ['luneva'];

export function storefrontFrom(env) {
  const wanted = String((env && env.NEXT_PUBLIC_STOREFRONT) || '').trim().toLowerCase();
  return STOREFRONTS.includes(wanted) ? wanted : '';
}

// Written out by name because Next.js only inlines NEXT_PUBLIC values it can see.
export const STOREFRONT = storefrontFrom({ NEXT_PUBLIC_STOREFRONT: process.env.NEXT_PUBLIC_STOREFRONT });

// Files and framework addresses a storefront copy serves as they are.
const PASS_THROUGH = [/^\/_next\//, /^\/favicon[.]ico$/, /^\/robots[.]txt$/, /^\/sitemap[.]xml$/];

// What the proxy does with an address:
//   { action: 'next' }             carry on as normal
//   { action: 'rewrite', path }    serve the storefront page at that internal address
//   { action: 'hidden' }           a storefront page or file address on Teracom's site: not found
//   { action: 'not_found' }        an API or internal address a storefront copy does not answer
export function storefrontAction(pathname, storefront) {
  const path = String(pathname || '/');
  // app/storefront/<name>/ pages and public/storefronts/<name>/ files.
  const internal = /^\/storefronts?(\/|$)/.test(path);
  if (!storefront) return internal ? { action: 'hidden' } : { action: 'next' };
  if (PASS_THROUGH.some((re) => re.test(path)) || path.startsWith(`/storefronts/${storefront}/`)) return { action: 'next' };
  // The shop's own APIs, and its share image (Next serves app/storefront/<name>/opengraph-image at this address).
  if (path.startsWith(`/api/storefront/${storefront}/`) || path.startsWith(`/storefront/${storefront}/opengraph-image`)) {
    return { action: 'next' };
  }
  if (path.startsWith('/api/') || internal) return { action: 'not_found' };
  return { action: 'rewrite', path: `/storefront/${storefront}${path === '/' ? '' : path}` };
}
