// The accounting platforms a business can connect (Robert, 28 November 2026). Pure, so the plain Node test
// runner can load it.
export const ACCOUNTING_KEYS = ['zoho_books', 'xero', 'myob', 'quickbooks'];
export const OAUTH_KEYS = ['xero', 'myob', 'quickbooks'];
export const PLATFORM_NAMES = { zoho_books: 'Zoho Books', xero: 'Xero', myob: 'MYOB Business', quickbooks: 'QuickBooks Online' };

// The advertising platforms with a Connect button (backend services/ad_oauth.py, 29 November 2026).
export const AD_CONNECT_NAMES = {
  ad_google_ads: 'Google Ads', ad_ebay: 'eBay', ad_pinterest: 'Pinterest', ad_linkedin: 'LinkedIn',
  ad_snapchat: 'Snapchat', ad_reddit: 'Reddit', ad_tiktok: 'TikTok',
};
// Every connection that signs in through /api/admin/connections/<key>/callback.
export const CONNECT_NAMES = { ...PLATFORM_NAMES, ...AD_CONNECT_NAMES };
export const CONNECT_KEYS = [...OAUTH_KEYS, ...Object.keys(AD_CONNECT_NAMES)];

/** The connection cards to show: an accounting platform's card only when it is the one chosen. */
export function visibleConnections(list, platform) {
  return (list || []).filter((item) => !ACCOUNTING_KEYS.includes(item.key) || item.key === platform);
}

// What an accounting package can do, from GET /staff/connections/accounting (backend
// services/accounting/interface.py OPERATIONS, "accounting packages at parity", 12 December 2026).
export const CAPABILITY_LABELS = {
  contact: 'Contacts',
  item: 'Items',
  invoice: 'Invoices',
  payment: 'Payments',
  credit_note: 'Credit notes',
  refund: 'Refunds',
  purchase_order: 'Purchase orders',
  delivery_note: 'Delivery notes',
};

/** One row per capability, in order. Only a real true counts as available. */
export function capabilityRows(capabilities) {
  return Object.entries(CAPABILITY_LABELS).map(([key, label]) => ({ key, label, ok: capabilities?.[key] === true }));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 24 * 60 * 60 * 1000;
const WARN_DAYS = 14;

function parseDate(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

// "3 Feb 2027" on the Melbourne calendar. Months are spelt here, not by Intl, so September is
// always "Sep" whatever the ICU version.
function shortDate(date) {
  const parts = {};
  for (const part of new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Melbourne', day: 'numeric', month: 'numeric', year: 'numeric',
  }).formatToParts(date)) parts[part.type] = part.value;
  return `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]} ${parts.year}`;
}

/** When the package's sign-in runs out, as a sentence for the card; '' when the backend does not know. */
export function expiryText(iso, now = new Date()) {
  const date = parseDate(iso);
  if (!date) return '';
  if (date.getTime() <= now.getTime()) return `Sign-in expired on ${shortDate(date)}; press Connect to sign in again`;
  return `Sign-in renews automatically; reconnect before ${shortDate(date)}`;
}

/** 'bad' once the sign-in has expired, 'warn' inside 14 days, otherwise ''. */
export function expiryTone(iso, now = new Date()) {
  const date = parseDate(iso);
  if (!date) return '';
  const left = date.getTime() - now.getTime();
  if (left <= 0) return 'bad';
  return left < WARN_DAYS * DAY_MS ? 'warn' : '';
}

/** The order-flow note under the capabilities, only while sending orders to the package is not built. */
export function orderFlowNote(built, name) {
  if (built !== false) return '';
  return `Sending orders to ${name} is being built; orders are still recorded in Sales > Orders and emailed to sales.`;
}

/** The notice after a sign-in comes back: ?xero=connected or ?xero=failed&reason=... */
export function connectNotice(query) {
  for (const key of CONNECT_KEYS) {
    const outcome = query?.[key];
    if (outcome === 'connected' || outcome === 'failed') {
      const reason = typeof query.reason === 'string' ? query.reason : '';
      const text = outcome === 'connected' ? `${CONNECT_NAMES[key]} is connected.` : `${CONNECT_NAMES[key]} did not connect.`;
      return { ok: outcome === 'connected', text: [text, reason].filter(Boolean).join(' ') };
    }
  }
  return null;
}
