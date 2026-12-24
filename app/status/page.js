import { notFound } from 'next/navigation';

import { BACKEND_API_URL } from '@/lib/config';

// Public status page (Robert, 2026-11-02: turn it on). On unless STATUS_PAGE=off is set for the
// site. It says only what was checked: that this page loaded, and that the store and accounts service
// and its database answered. An answer is kept for 30 seconds, so repeated visits do not check again each time. Search engines leave it out: a page that changes every load is no use in results.
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Service status | Teracom Solutions',
  description: 'Whether the Teracom Solutions website and online store are working right now.',
  robots: { index: false, follow: false },
};

async function backendHealth() {
  const started = Date.now();
  try {
    const response = await fetch(`${BACKEND_API_URL}/healthz`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (response.ok) return { ok: true, detail: `The service and its database answered in ${Date.now() - started} ms.` };
    return { ok: false, detail: `The service answered, but said it is not working properly (code ${response.status}). Please try again in a few minutes.` };
  } catch (error) {
    const late = error?.name === 'TimeoutError';
    return { ok: false, detail: `The service ${late ? 'did not answer within 5 seconds' : 'could not be reached'}. Please try again in a few minutes.` };
  }
}

async function backendVersion() {
  try {
    const response = await fetch(`${BACKEND_API_URL}/about/version`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

const KEEP_MS = 30 * 1000;
let saved = null; // { at, answer }

function check() {
  if (!saved || Date.now() - saved.at >= KEEP_MS) {
    const at = Date.now();
    saved = { at, answer: Promise.all([backendHealth(), backendVersion()]).then(([health, version]) => ({ at, health, version })) };
  }
  return saved.answer;
}

function Row({ name, ok, detail }) {
  return (
    <tr>
      <td>{name}</td>
      <td><strong className={ok ? 'status-ok' : 'status-bad'}>{ok ? 'Working' : 'Having problems'}</strong></td>
      <td className="status-detail">{detail}</td>
    </tr>
  );
}

export default async function StatusPage() {
  if (process.env.STATUS_PAGE === 'off') notFound();
  const { at, health, version } = await check();
  const checked = new Date(at).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', dateStyle: 'medium', timeStyle: 'short' });
  return (
    <main id="main-content" className="section status-page">
      <div className="container">
        <span className="eyebrow">Service status</span>
        <h1>{health.ok ? 'The website and store are answering' : 'The online store is having problems'}</h1>
        <p className="lead">Checked {checked} Sydney time. A check is kept for 30 seconds; reload the page after that to check again.</p>
        <table className="status-table">
          <thead><tr><th>Service</th><th>Now</th><th>Detail</th></tr></thead>
          <tbody>
            <Row name="Website" ok detail="This page loaded, so the website is answering." />
            <Row
              name="Online store and accounts"
              ok={health.ok}
              detail={health.detail}
            />
          </tbody>
        </table>
        <p className="status-detail">Not checked here: card payments, emails, stock and price updates, and deliveries.</p>

        <h2>How we look after your information</h2>
        <ul className="status-list">
          <li>Every page is served over an encrypted connection (HTTPS).</li>
          <li>Card payments are taken by Stripe; card numbers never reach our own servers.</li>
          <li>Staff sign in to manage the site with a password and can add a second step (a code from an authenticator app), and every staff action is recorded.</li>
          <li>Your account password is stored only as a one-way scrambled copy, so nobody at Teracom can read it.</li>
          <li>Every change to the website is tested before it goes live, including a check in a real browser.</li>
          <li>The software the site is built on is checked every day for newer versions and published security problems, and updated after testing.</li>
        </ul>

        <h2>Current version</h2>
        <p>
          Store and accounts service: {version ? `version ${version.version}, released ${String(version.build_time || '').slice(0, 10)}` : 'not available right now'}.
          {process.env.BUILD_COMMIT ? ` Website build ${String(process.env.BUILD_COMMIT).slice(0, 7)}.` : ''}
        </p>
        <p className="status-detail">Something not working? <a href="/contact">Contact us</a> or call during business hours, and tell us what you were doing when it went wrong.</p>
      </div>
    </main>
  );
}
