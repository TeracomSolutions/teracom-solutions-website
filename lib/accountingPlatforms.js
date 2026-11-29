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
