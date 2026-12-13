// Pure helpers for the Social area of the console: the networks and what
// each needs, the channels an update can go to, and the sentences the
// screens show. No React here so the plain Node test runner can load it.
import { formatDateTime } from './adminFormat.js';
import { topicLabel } from './customerTopics.js';

// X's four OAuth 1.0a keys keep working until X retires them; Connect to X (OAuth 2.0) replaces them.
export const X_OLD_KEYS_NOTE = '(old OAuth 1.0a keys: stop working 31 Mar 2027; leave blank once connected)';

export const NETWORKS = [
  {
    key: 'linkedin',
    label: 'LinkedIn',
    credentialFields: [
      ['access_token', 'Access token'],
      ['author_urn', 'Author URN (urn:li:organization:...)'],
    ],
    help: 'A LinkedIn Developer app with the Community Management API; the author URN is the company page. Steps under Help on this card.',
  },
  {
    key: 'facebook',
    label: 'Facebook',
    credentialFields: [
      ['access_token', 'Page access token'],
      ['page_id', 'Page ID'],
      ['app_id', 'App ID (keeps the token from expiring)'],
      ['app_secret', 'App secret'],
    ],
    help: 'A Meta for Developers app. With its App ID and App secret saved here, any token you paste is swapped on Save for one that does not expire (Instagram too). Steps under Help on this card.',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    credentialFields: [
      ['access_token', 'Access token'],
      ['ig_user_id', 'Instagram business account ID'],
    ],
    help: 'An Instagram Business account linked to the Facebook Page, using the same Page access token. Steps under Help on this card.',
  },
  {
    key: 'x',
    label: 'X',
    credentialFields: [
      ['client_id', 'OAuth 2.0 Client ID'],
      ['client_secret', 'OAuth 2.0 Client secret'],
      ['api_key', `API key ${X_OLD_KEYS_NOTE}`],
      ['api_secret', `API key secret ${X_OLD_KEYS_NOTE}`],
      ['access_token', `Access token ${X_OLD_KEYS_NOTE}`],
      ['access_token_secret', `Access token secret ${X_OLD_KEYS_NOTE}`],
    ],
    // Signed in with the Connect to X button (OAuth 2.0 with PKCE); that saves the refresh token.
    connect: true,
    connectLabel: 'Connect to X',
    callbackLabel: 'Callback URI for the X app',
    help: 'Create the app in the X Developer Console. Under User authentication settings choose type Web App (confidential client), set Callback URI to the address shown below, and allow the scopes tweet.read, tweet.write, users.read, offline.access and media. Then Save the OAuth 2.0 Client ID and secret here and press Connect to X. Steps under Help on this card.',
  },
  {
    key: 'snapchat',
    label: 'Snapchat',
    credentialFields: [
      ['client_id', 'Client ID (Snap OAuth app)'],
      ['client_secret', 'Client secret'],
    ],
    // Signed in with the Connect Snapchat button; that saves the refresh token and the profile id.
    connect: true,
    connectLabel: 'Connect Snapchat',
    callbackLabel: 'Redirect URI for the Snap app',
    help: 'A Snap Business Manager OAuth app that Snap has allowlisted for its Public Profile API. Save its Client ID and secret, then Connect Snapchat. Posts go out as a Story. Steps under Help on this card.',
  },
  {
    key: 'youtube',
    label: 'YouTube',
    credentialFields: [],
    help: 'Link only: the channel icon in the footer.',
  },
];

export const CHANNELS = [
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'x', label: 'X' },
  { key: 'snapchat', label: 'Snapchat' },
  { key: 'email', label: 'Customer email' },
];

export const X_LIMIT = 280;
// X shortens every link to 23 characters, plus the line break before it.
export const X_LINK_COST = 24;

const TONES = {
  ready: 'ok',
  sent: 'ok',
  failing: 'bad',
  failed: 'bad',
  sending: 'warn',
  scheduled: 'warn',
};

export function statusTone(status) {
  return TONES[status] || 'muted';
}

export function statusLabel(status) {
  if (!status) return '';
  if (status === 'not_configured') return 'Not set up';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function channelLabel(key) {
  return CHANNELS.find((c) => c.key === key)?.label || key;
}

// Where a card's Connect button asks for the sign-in address (through this site's own /api/admin routes).
// X is named by its account id (the backend also takes "x"); Snapchat has one fixed route.
export function connectPath(network, account) {
  if (network?.key === 'x') return `/api/admin/social/accounts/${encodeURIComponent(account?.id || 'x')}/x/connect`;
  return `/api/admin/social/${network?.key}/authorize`;
}

function queryValue(query, name) {
  if (!query) return '';
  const value = typeof query.get === 'function' ? query.get(name) : query[name];
  return typeof value === 'string' ? value : '';
}

// Back from a sign-in: ?<key>=connected, ?<key>=failed&reason=..., or the X backend's ?x_error=<reason>.
// Returns { ok, text } for the notice, or null when the address says nothing about it.
export function connectOutcome(key, label, query) {
  const outcome = queryValue(query, key);
  const error = queryValue(query, `${key}_error`);
  if (outcome === 'connected') return { ok: true, text: `${label} connected. Posting is ready; press Check any time.` };
  if (outcome === 'failed' || error) {
    return { ok: false, text: `${label} did not connect: ${error || queryValue(query, 'reason') || 'no reason given'}` };
  }
  return null;
}

// The backend's X callback answers with a redirect to the Social page. Only its outcome is kept, on this
// site's own /admin/social, so the browser can never be sent to another host.
const X_RETURN_KEYS = ['x', 'x_error', 'reason'];

export function xReturnPath(location) {
  const out = new URLSearchParams();
  let found = null;
  try {
    found = location ? new URL(String(location), 'http://site.invalid').searchParams : null;
  } catch {
    found = null;
  }
  for (const key of X_RETURN_KEYS) {
    const value = found?.get(key);
    if (value) out.set(key, value.slice(0, 200));
  }
  if (!out.get('x') && !out.get('x_error')) out.set('x_error', 'X did not send the browser back.');
  return `/admin/social?${out.toString()}`;
}

// The characters X will count for this update.
export function xLength(body, linkUrl) {
  return (body || '').trim().length + (linkUrl && linkUrl.trim() ? X_LINK_COST : 0);
}

export function validateUpdate({ title, body, channels, image_url: imageUrl, link_url: linkUrl } = {}) {
  const errors = [];
  const chosen = Array.isArray(channels) ? channels : [];
  if (!title || !title.trim()) errors.push('Give the update a title.');
  if (!body || !body.trim()) errors.push('Write the update.');
  if (chosen.length === 0) errors.push('Choose at least one channel.');
  if (chosen.includes('x')) {
    const count = xLength(body, linkUrl);
    if (count > X_LIMIT) errors.push(`X allows ${X_LIMIT} characters including the link; this is ${count}.`);
  }
  if (chosen.includes('instagram') && !(imageUrl && imageUrl.trim())) errors.push('Instagram needs an image link.');
  return errors;
}

export function describeAudience(audience) {
  const who = describeWho(audience);
  return audience?.topic ? `${who}, who asked for ${topicLabel(audience.topic).toLowerCase()}` : who;
}

function describeWho(audience) {
  const tiers = Array.isArray(audience?.tiers) ? audience.tiers.filter(Boolean) : [];
  if (audience?.trade === true) return tiers.length ? `Trade customers, tiers: ${tiers.join(', ')}` : 'Trade customers who agreed to hear from us';
  if (tiers.length) return `Tiers: ${tiers.join(', ')}`;
  return 'All customers who agreed to hear from us';
}

export function summariseDeliveries(deliveries = []) {
  if (!Array.isArray(deliveries) || deliveries.length === 0) return '';
  return deliveries
    .map((d) => {
      const label = channelLabel(d.channel);
      const detail = d.detail ? ` (${d.detail})` : '';
      return `${label} ${d.status}${detail}`;
    })
    .join('; ');
}

// The one date a history row shows: when it went, else when it will, else when it was written.
export function updateWhen(update) {
  return formatDateTime(update?.sent_at || update?.scheduled_at || update?.created_at, '');
}

// Which channels of an update still have work in flight.
export function isInFlight(update) {
  return update?.status === 'sending' || update?.status === 'scheduled';
}
