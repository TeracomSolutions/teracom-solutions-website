'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function AdminChangePassword({ mfaEnabled }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    // Client-side validation (NIST SP 800-63B-4: minimum 15 characters;
    // minimum 8 when two-factor or a passkey is also in use). The server
    // enforces the full rules including the blocklist check.
    if (!current) {
      setError('Enter your current password.');
      return;
    }
    const minLen = mfaEnabled ? 8 : 15;
    if (next.length < minLen) {
      setError(`Use at least ${minLen} characters${mfaEnabled ? '' : '; with two-factor or a passkey the minimum is 8'}.`);
      return;
    }
    if (next !== confirm) {
      setError('The new passwords do not match.');
      return;
    }
    if (mfaEnabled && !code) {
      setError('Enter your two-factor code.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: current,
          new_password: next,
          code: code || undefined, // only send if enabled
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.detail || 'The password was not changed.');

      // Clear all fields on success
      setCurrent('');
      setNext('');
      setConfirm('');
      setCode('');

      // Set notice with session information if applicable
      let message = 'Your password has been changed.';
      if (data.other_sessions_signed_out && data.other_sessions_signed_out > 0) {
        message += ` ${data.other_sessions_signed_out} other signed-in session(s) were signed out.`;
      }
      setNotice(message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form admin-card" onSubmit={submit}>
      <h2>Change password</h2>
      <label>
        Current password
        <div className="password-input-wrap">
          <input
            type={showCurrent ? 'text' : 'password'}
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            maxLength={128}
          />
          <button type="button" className="password-toggle" onClick={() => setShowCurrent(!showCurrent)} aria-label={showCurrent ? 'Hide password' : 'Show password'}>
            {showCurrent ? <EyeOff size={16} strokeWidth={2} /> : <Eye size={16} strokeWidth={2} />}
          </button>
        </div>
      </label>
      <label>
        New password
        <div className="password-input-wrap">
          <input
            type={showNext ? 'text' : 'password'}
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            maxLength={128}
          />
          <button type="button" className="password-toggle" onClick={() => setShowNext(!showNext)} aria-label={showNext ? 'Hide password' : 'Show password'}>
            {showNext ? <EyeOff size={16} strokeWidth={2} /> : <Eye size={16} strokeWidth={2} />}
          </button>
        </div>
        <span className="admin-muted">At least 15 characters (8 when two-factor or a passkey is in use), up to 128. Any printable characters allowed. Checked against a common-password blocklist and your own details.</span>
      </label>
      <label>
        Confirm new password
        <div className="password-input-wrap">
          <input
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            maxLength={128}
          />
          <button type="button" className="password-toggle" onClick={() => setShowConfirm(!showConfirm)} aria-label={showConfirm ? 'Hide password' : 'Show password'}>
            {showConfirm ? <EyeOff size={16} strokeWidth={2} /> : <Eye size={16} strokeWidth={2} />}
          </button>
        </div>
      </label>
      {mfaEnabled && (
        <label>
          Two-factor code
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={20}
          />
          <span className="admin-muted">The six-digit code from your authenticator app or Zoho Vault, or a backup code.</span>
        </label>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-note-banner" role="status">{notice}</p>}
      <div className="admin-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
      </div>
    </form>
  );
}