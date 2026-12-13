'use client';

import { useState } from 'react';

import ConnectionInstructions from '@/components/ConnectionInstructions';
import { emailFieldLabel, emailMethodLabel, visibleFields } from '@/lib/emailSending';

// The settings for one connection the console keeps itself: the Zoho
// Books, Cloudflare, Coolify, Stripe, Turnstile and email keys, and the warning levels of the
// backend's own checks. Saved keys are never sent back: a blank secret box
// keeps the saved one. The steps and their sources are in lib/connectionInstructions.js.
// Email sending shows the mail server boxes or the Microsoft 365 (Graph) boxes, by its Method (lib/emailSending.js).
const OPTION_LABELS = { true: 'Yes', false: 'No' };

function optionLabel(connectionKey, field, option) {
  if (connectionKey === 'email' && field.name === 'method') return emailMethodLabel(option);
  return OPTION_LABELS[option] || option;
}

// Settings that belong to this console, not to an outside provider: a short reminder, not set-up steps.
const TIPS = {
  marketplace: [
    'Read-only lets you search suppliers and import drafts. Sending orders to suppliers stays off until you switch it on here, and each order still needs your approval and a tick.',
    'Supplier prices are converted to Australian dollars at the rate below; update it when the exchange rate moves.',
  ],
};

export default function AdminConnectionForm({ connection, onSaved, onCancel }) {
  const [values, setValues] = useState(() => {
    const start = Object.fromEntries(connection.fields.map((field) => [field.name, field.secret ? '' : field.value || '']));
    // Nothing saved yet means the mail server, as the backend does.
    if (connection.key === 'email' && 'method' in start && !start.method) start.method = 'smtp';
    return start;
  });
  const shownFields = visibleFields(connection.key, connection.fields, values);
  const instructionsPart = connection.key === 'email' ? (values.method === 'm365_graph' ? 'graph' : 'main') : 'all';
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
      <ConnectionInstructions connectionKey={connection.key} listClass="connection-steps" part={instructionsPart} />
      {TIPS[connection.key] ? (
        <ul className="connection-steps">
          {TIPS[connection.key].map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
      ) : null}
      {connection.redirect_uri ? (
        <div>
          <p className="admin-muted">Redirect address to enter on the provider&apos;s site:</p>
          <code className="connection-code">{connection.redirect_uri}</code>
        </div>
      ) : null}
      {shownFields.map((field) => (
        <label key={field.name}>
          {emailFieldLabel(connection.key, field)}
          {field.options ? (
            <select
              value={values[field.name]}
              onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
            >
              {field.options.map((option) => (
                <option key={option} value={option}>{optionLabel(connection.key, field, option)}</option>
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