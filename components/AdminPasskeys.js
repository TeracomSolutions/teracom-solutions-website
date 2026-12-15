'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Plus, Trash2 } from 'lucide-react';

import { formatDateTime } from '@/lib/adminFormat';

// Manage passkeys (WebAuthn) for the signed-in staff member.
// Each person can add one or more passkeys, name each one, see when it was last used,
// and remove it. Passkeys are phishing-resistant per NIST SP 800-63B-4.

// Convert a base64url string to an ArrayBuffer (used by WebAuthn APIs).
function base64urlToBuffer(b64url) {
  const binString = atob(
    b64url.replace(/_/g, '/').replace(/-/g, '+')
  );
  const buf = new ArrayBuffer(binString.length);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < binString.length; i++) {
    bytes[i] = binString.charCodeAt(i);
  }
  return buf;
}

// Convert an ArrayBuffer to a base64url string.
function bufferToBase64url(buffer) {
  const bytes = new Uint8Array(buffer);
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function call(url, body) {
  const res = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'The request failed.');
  return data;
}

async function callDelete(url) {
  const res = await fetch(url, { method: 'DELETE' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'The request failed.');
  return data;
}

export default function AdminPasskeys() {
  const [passkeys, setPasskeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [registering, setRegistering] = useState(false);
  const [newName, setNewName] = useState('');

  async function load() {
    try {
      const data = await call('/api/admin/passkeys');
      setPasskeys(Array.isArray(data) ? data : []);
    } catch {
      // keep what we have
    } finally {
      setLoading(false);
    }
  }

  // Load passkeys on mount
  useEffect(() => {
    load();
  }, []);

  async function startRegistration() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const options = await call('/api/admin/passkeys/register/start', {});

      // Convert base64url challenge to ArrayBuffer and prepare allowCredentials
      const publicKeyOptions = { ...options.options };
      publicKeyOptions.challenge = base64urlToBuffer(publicKeyOptions.challenge);
      if (publicKeyOptions.user?.id) {
        publicKeyOptions.user.id = base64urlToBuffer(publicKeyOptions.user.id);
      }
      if (publicKeyOptions.allowCredentials) {
        publicKeyOptions.allowCredentials = publicKeyOptions.allowCredentials.map((cred) => ({
          ...cred,
          id: base64urlToBuffer(cred.id),
        }));
      }

      // Use the WebAuthn browser API to create the credential
      const credential = await window.navigator.credentials.create({
        publicKey: publicKeyOptions,
      });

      // Serialise the credential for the server
      const credentialData = {
        id: credential.id,
        rawId: bufferToBase64url(credential.rawId),
        response: {
          attestationObject: bufferToBase64url(credential.response.attestationObject),
          clientDataJSON: bufferToBase64url(credential.response.clientDataJSON),
        },
        type: credential.type,
      };

      // Send the credential back to complete registration
      const result = await call('/api/admin/passkeys/register/complete', {
        registrationId: options.registrationId,
        credential: credentialData,
        displayName: newName.trim() || 'My passkey',
      });

      setNotice(result.message || 'Passkey added.');
      setNewName('');
      setRegistering(false);
      await load();
    } catch (err) {
      setError(err.message || 'Could not add the passkey.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(passkey) {
    const label = passkey.display_name || 'this passkey';
    if (!window.confirm(`Remove ${label}? You will no longer be able to sign in with it.`)) return;
    setBusy(true);
    setError('');
    try {
      await callDelete(`/api/admin/passkeys/${passkey.id}`);
      setNotice(`${label} was removed.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-passkeys">
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-note-banner" role="status">{notice}</p>}

      <div className="admin-card">
        <h2>
          <KeyRound size={18} strokeWidth={2} aria-hidden="true" /> Passkeys
        </h2>
        <p className="admin-muted">
          A passkey is a phishing-resistant sign-in method using your device&apos;s built-in security (fingerprint, face scan, or PIN).
          You can add more than one and use any of them to sign in. Your password and two-factor code remain as a fallback.
        </p>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Last used</th>
                <th>Added</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="admin-muted">Loading passkeys…</td>
                </tr>
              ) : passkeys.length === 0 ? (
                <tr>
                  <td colSpan={4} className="admin-muted">No passkeys added yet.</td>
                </tr>
              ) : (
                passkeys.map((pk) => (
                  <tr key={pk.id}>
                    <td>{pk.display_name || 'Unnamed'}</td>
                    <td>{formatDateTime(pk.last_used_at, 'Never')}</td>
                    <td>{formatDateTime(pk.created_at)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={Boolean(busy)}
                        onClick={() => remove(pk)}
                        title={`Remove ${pk.display_name || 'this passkey'}`}
                      >
                        <Trash2 size={14} strokeWidth={2} aria-hidden="true" /> Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {registering ? (
          <form onSubmit={(e) => { e.preventDefault(); startRegistration(); }} className="admin-form">
            <h3>Add a passkey</h3>
            <label>
              Name for this passkey
              <input
                type="text"
                placeholder="e.g. Work laptop, iPhone 15"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={64}
              />
            </label>
            <p className="admin-muted">Give it a name so you can tell them apart later.</p>
            <div className="admin-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? 'Adding…' : 'Add passkey'}
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRegistering(false)} disabled={busy}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="admin-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setRegistering(true)}
              disabled={busy}
            >
              <Plus size={14} strokeWidth={2} aria-hidden="true" /> Add a passkey
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
