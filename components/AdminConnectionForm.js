'use client';

import { useState } from 'react';

// The settings for one connection the console keeps itself: the Zoho
// Books, Cloudflare, Coolify, Stripe, Turnstile and email keys, and the warning levels of the
// backend's own checks. Saved keys are never sent back: a blank secret box
// keeps the saved one. The steps follow each provider's own guide
// (checked 2026-10-04).
const OPTION_LABELS = { true: 'Yes', false: 'No' };

const HOW_TO = {
  email: [
    'Settings saved here replace the ones in the server settings file. Leave Password blank to keep the current one.',
    'Press Test afterwards: it signs in to the mail server without sending anything.',
  ],
  zoho_books: [
    'Open the Zoho API Console for your data centre: api-console.zoho.com (US), api-console.zoho.com.au (Australia), api-console.zoho.eu (Europe), api-console.zoho.in (India) or api-console.zoho.jp (Japan). Set Data centre below to the same one.',
    'Click Add Client and choose Server-based Applications. Do not use Self Client: it has no redirect address and fails with Invalid Redirect Uri. To reuse an existing Server-based client, open it and add the address below to its Authorized Redirect URIs.',
    'Client Name: Teracom website. Homepage URL: https://www.teracomsolutions.com.au. Authorized Redirect URI: the address shown below, exactly as written. Click Create.',
    'Copy the Client ID (it starts 1000.) and the Client Secret into the boxes here. The Organisation ID is a different number: in Zoho Books open Settings, then Organization Profile, and copy the Organization ID (for testing, use the ID of your test sandbox organisation).',
    'Save, then press Connect to Zoho Books.',
  ],
  cloudflare: [
    'In the Cloudflare dashboard go to My Profile, API Tokens, and select Create Token, then Create Custom Token.',
    'Permissions: Account, Cloudflare Tunnel, Read; and Zone, Zone, Read.',
    'Account Resources: Include, the Teracom account. Zone Resources: Include, Specific zone, teracomsolutions.com.au.',
    'Continue to summary, Create Token, and paste the token here. Cloudflare shows it only once.',
  ],
  coolify: [
    "Coolify hosts this website. Open Coolify (on the office network), then Keys & Tokens, API tokens, and create a token for this console with read, write and deploy.",
    "Paste the token here. Coolify address is the address you open Coolify at, for example http://10.0.0.193:8000.",
    "Application uuid: open this website's application in Coolify; the uuid is the last part of the page address. Use this business's own website only: the console refuses an application that does not serve this website's address.",
    'Press Save, then Test: it reads the application and its latest deployment.',
  ],
  stripe: [
    'Open the API keys page of the Stripe Dashboard (dashboard.stripe.com/apikeys). Copy the Secret key (or a restricted key with the access checkout needs) and the Publishable key.',
    'Open the Webhooks page (dashboard.stripe.com/webhooks), choose the endpoint that ends /api/webhooks/stripe and reveal its Signing secret (it starts whsec_).',
    "Paste them here and Save. The keys are stored encrypted, written into this website's Coolify application and the website is redeployed, which takes a few minutes; the key is tested straight away. Leave a box blank to keep what is already set.",
  ],
  turnstile: [
    'In the Cloudflare dashboard open Turnstile and choose the widget for this website (or add one for its domain).',
    "Copy the Site key and the Secret key into the boxes here and Save. They are stored encrypted, written into this website's Coolify application and the website is redeployed, which takes a few minutes; the secret key is tested straight away.",
  ],
  network_folder: [
    'Use a user on the NAS or file server that may write to the folder (on a Synology: Control Panel, User & Group; give it Read/Write on the shared folder). A user just for this is best.',
    'Server is the address you use in Windows Explorer without the slashes, for example 10.0.0.12. Shared folder is the next part, for example Robert Urpis.',
    'Folder inside the share is optional: everything goes under it, for example Teracom Solution Pty Ltd/Forms. It is made if it is not there.',
    'Press Save, then Test: it signs in, writes a small file and deletes it. Then choose which forms go there on the Forms page, under Where forms go.',
  ],
  voice: [
    'In the Azure portal (portal.azure.com) choose Create a resource, search for Speech and create a Speech resource.',
    'Pick a subscription and resource group, set the region to Australia East, name it, and choose the Free F0 pricing tier if it is offered (otherwise Standard S0, which is pay as you go).',
    'When it has deployed, open the resource and go to Keys and Endpoint. Copy KEY 1 into the Azure Speech key box here. The region box should match the one you chose, australiaeast for Australia East.',
    'Set Voice engine to azure, pick a voice (Natasha is the default Australian one), Save, press Test, then Hear it to listen.',
  ],
  marketplace: [
    'Read-only lets you search suppliers and import drafts. Sending orders to suppliers stays off until you switch it on here, and each order still needs your approval and a tick.',
    'Supplier prices are converted to Australian dollars at the rate below; update it when the exchange rate moves.',
  ],
  mp_cj: [
    'Sign in to CJ Dropshipping (cjdropshipping.com). In the left menu open Apps, then Install App, and under Others install the API app (skip this if it already shows a green tick).',
    'Open the API tab of your CJ account and press Add API. Name it Teracom, set Type to API Key and press Confirm.',
    'Copy the API Key from that row and paste it into the CJ API key box here. Leave Test mode on until you are happy: in test mode CJ makes sandbox orders that are not real and not paid.',
    'Press Save, then Test.',
  ],
  mp_aliexpress: [
    'Create a developer account at openservice.aliexpress.com, open App Console and apply for the Dropshipping Developer application category. AliExpress reviews and approves it.',
    'When it is approved, create your app. Callback URL: https://www.teracomsolutions.com.au/api/admin/marketplace/aliexpress/callback',
    'Copy the App Key and App Secret from the app into the boxes here and press Save.',
    'On the Marketplace page press Connect AliExpress and sign in with the AliExpress account that will place the orders. In test mode orders are created but not paid.',
  ],
  mp_banggood: [
    'Banggood only gives API access to approved dropshippers. Apply through the Banggood Open Platform (api.banggood.com); your server address has to be registered with them.',
    'When you are approved, copy the App ID and App Secret into the boxes here and press Save. The Banggood connector is not built yet; the keys are kept safely until it is.',
  ],
  web_search: [
    'SearXNG is our own search service on the server. It needs no key and is the default; pick another engine and paste its key only if you want one.',
    'Serper (serper.dev) gives Google results: sign up, copy the API key from the dashboard (2,500 free searches, then pay as you go).',
    'Tavily (tavily.com) is built for AI: sign up and copy the API key that starts with tvly- (1,000 free searches a month).',
    'Brave Search (api-dashboard.search.brave.com): create a subscription token (it has a free plan); Scout research uses SearXNG when Brave is chosen; Tera and the checks use Brave.',
    'Choose the engine, paste the key, Save, then press Test. If the chosen engine ever fails, SearXNG is used instead.',
  ],
};

export default function AdminConnectionForm({ connection, onSaved, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(connection.fields.map((field) => [field.name, field.secret ? '' : field.value || ''])),
  );
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const url = `/api/admin/connections/${encodeURIComponent(connection.key)}`;
  const hasKeys = connection.fields.some((field) => field.secret) && connection.key !== 'email';
  const clearLabel = hasKeys ? 'Remove keys' : connection.key === 'email' ? 'Use the server settings' : 'Reset to defaults';
  const websiteKeys = ['stripe', 'turnstile'].includes(connection.key);
  const clearQuestion = websiteKeys
    ? `Forget the ${connection.name} keys saved here? The website keeps the ones already in Coolify.`
    : hasKeys ? `Remove every key for ${connection.name}?` : `Forget the settings saved here for ${connection.name}?`;

  async function send(method, label, done) {
    setBusy(label);
    setError('');
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'PUT' ? JSON.stringify({ values }) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || data.detail || 'That did not save.');
        return;
      }
      // Stripe and Turnstile: the backend says whether the key reached the website and how its test went.
      onSaved(data.message || done, data.sent_to_website !== false);
    } catch {
      setError('That did not save. Check your connection and try again.');
    } finally {
      setBusy('');
    }
  }

  function submit(event) {
    event.preventDefault();
    send('PUT', 'save', `${connection.name} saved. Press Test to check it.`);
  }

  return (
    <form className="admin-form connection-form" onSubmit={submit}>
      {HOW_TO[connection.key] ? (
        <ol className="connection-steps">
          {HOW_TO[connection.key].map((step) => <li key={step}>{step}</li>)}
        </ol>
      ) : null}
      {connection.redirect_uri ? (
        <div>
          <p className="admin-muted">Redirect address for Zoho:</p>
          <code className="connection-code">{connection.redirect_uri}</code>
        </div>
      ) : null}
      {connection.fields.map((field) => (
        <label key={field.name}>
          {field.label}
          {field.options ? (
            <select
              value={values[field.name]}
              onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
            >
              {field.options.map((option) => (
                <option key={option} value={option}>{OPTION_LABELS[option] || option}</option>
              ))}
            </select>
          ) : (
            <input
              type={field.secret ? 'password' : 'text'}
              autoComplete={field.secret ? 'new-password' : 'off'}
              value={values[field.name]}
              placeholder={field.secret ? (field.set ? `Saved (${field.hint}). Leave blank to keep it.` : 'Paste it here') : field.default || ''}
              onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
            />
          )}
        </label>
      ))}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="admin-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={Boolean(busy)}>
          {busy === 'save' ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>Cancel</button>
        {confirmClear ? (
          <>
            <span className="admin-muted">{clearQuestion}</span>
            <button type="button" className="btn btn-secondary btn-sm" disabled={Boolean(busy)} onClick={() => send('DELETE', 'clear', `${connection.name}: done.`)}>
              {busy === 'clear' ? 'Working…' : 'Yes'}
            </button>
            <button type="button" className="admin-link-btn" onClick={() => setConfirmClear(false)}>No</button>
          </>
        ) : (
          <button type="button" className="admin-link-btn" onClick={() => setConfirmClear(true)}>{clearLabel}</button>
        )}
      </div>
    </form>
  );
}