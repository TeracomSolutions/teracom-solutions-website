// The address a visitor's browser should be sent to (website checks, 12 December 2026).
// On Coolify the app runs behind a proxy, and inside a Route Handler req.url names the
// container (http://localhost:3001), not www.teracomsolutions.com.au. A redirect built
// from req.url sent every visitor to localhost: the download links on Resources, the
// contact form's no-JavaScript reply, sign out, and the Zoho, Google, AliExpress,
// Snapchat and Connections sign-in returns. Redirects are built from this site's own
// address (NEXT_PUBLIC_SITE_URL, set at build) instead, and fall back to req.url only
// when that is unset or itself local (development on a laptop).
const LOCAL_HOST = /^(localhost|127\.|0\.0\.0\.0|\[::1?\]$|::1?$)/i;

export function publicOrigin(req, env = process.env) {
  const configured = String(env.NEXT_PUBLIC_SITE_URL || '').trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (!LOCAL_HOST.test(url.hostname)) return url.origin;
    } catch {
      // A malformed setting falls through to the request's own address.
    }
  }
  return new URL(req.url).origin;
}

export function publicUrl(path, req, env = process.env) {
  return new URL(path, publicOrigin(req, env));
}
