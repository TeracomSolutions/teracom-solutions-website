'use client';

import { useState } from 'react';
import { ShieldCheck, LockKeyhole, KeyRound } from 'lucide-react';

// Platform security settings for sign-in.
// - Failed sign-in attempts before temporary lock (default 3)
// - Lock time in minutes (default 15)
// - Require passkeys for administrators (default off)

async function call(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'The request failed.');
  return data;
}

export default function AdminSecuritySettings({ initial }) {
  const [maxAttempts, setMaxAttempts] = useState(initial?.max_failed_attempts ?? 3);
  const [lockMinutes, setLockMinutes] = useState(initial?.lock_minutes ?? 15);
  const [requirePasskeysForAdmins, setRequirePasskeysForAdmins] = useState(Boolean(initial?.require_passkeys_for_admins));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function save() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await call('/api/admin/security/settings', {
        max_failed_attempts: parseInt(maxAttempts, 10),
        lock_minutes: parseInt(lockMinutes, 10),
        require_passkeys_for_admins: requirePasskeysForAdmins,
      });
      setNotice('Security settings saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-card">
      <h2>
        <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" /> Sign-in security
      </h2>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-note-banner" role="status">{notice}</p>}

      <div className="admin-form">
        <label>
          <span>
            <LockKeyhole size={14} strokeWidth={2} aria-hidden="true" /> Failed sign-in attempts before a temporary lock
          </span>
          <input
            type="number"
            min={1}
            max={10}
            value={maxAttempts}
            onChange={(e) => setMaxAttempts(e.target.value)}
          />
          <span className="admin-muted">After this many failed attempts from the same IP, the account is locked for the time below. Default is 3.</span>
        </label>

        <label>
          <span>
            <LockKeyhole size={14} strokeWidth={2} aria-hidden="true" /> Lock time (minutes)
          </span>
          <input
            type="number"
            min={5}
            max={60}
            value={lockMinutes}
            onChange={(e) => setLockMinutes(e.target.value)}
          />
          <span className="admin-muted">How long an account stays locked after too many failed attempts. Default is 15 minutes.</span>
        </label>

        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={requirePasskeysForAdmins}
            onChange={(e) => setRequirePasskeysForAdmins(e.target.checked)}
          />
          <span>
            <KeyRound size={14} strokeWidth={2} aria-hidden="true" /> Require passkeys for administrators
          </span>
          <span className="admin-muted">When on, administrators must have at least one passkey registered. Default is off.</span>
        </label>

        <div className="admin-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
