'use client';

import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import AdminBrand from '@/components/AdminBrand';
import { loginScene } from '@/lib/loginScene';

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

// Staff sign-in in two steps: password, then (for an account with two-factor
// on) the six-digit code from an authenticator app or Zoho Vault, or one
// backup code. The password step hands back a short-lived challenge token;
// no session exists until the code is accepted.
// Passkey sign-in (WebAuthn) is available as an alternative: phishing-resistant,
// per NIST SP 800-63B-4. Password + two-factor stays as the fallback.
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [code, setCode] = useState('');
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Sent here by the automatic sign-out (or an ended session): say why.
  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get('reason');
    if (reason === 'idle') setNotice('You were signed out after a period of inactivity. Sign in again to carry on.');
    else if (reason === 'expired') setNotice('Your session has ended. Please sign in again.');
  }, []);
  const [submitting, setSubmitting] = useState(false);

  async function handlePassword(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed.');
        return;
      }
      if (data.mfaRequired) {
        setChallengeToken(data.challengeToken);
        setCode('');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Unable to reach the login service.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCode(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeToken, code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'That code is not right.');
        if (res.status === 401 && /sign in again/i.test(data.error || '')) {
          setChallengeToken('');
        }
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Unable to reach the login service.');
    } finally {
      setSubmitting(false);
    }
  }

  // Passkey (WebAuthn) sign-in flow
  async function handlePasskey() {
    setError('');
    setSubmitting(true);
    try {
      // Start the passkey login on the server
      const startRes = await fetch('/api/admin/passkey/login/start', { method: 'POST' });
      const startData = await startRes.json();
      if (!startRes.ok) {
        setError(startData.error || 'Could not start passkey sign-in.');
        return;
      }

      // Convert base64url strings to ArrayBuffers for the WebAuthn API
      const publicKeyOptions = { ...startData.options };
      publicKeyOptions.challenge = base64urlToBuffer(publicKeyOptions.challenge);
      if (publicKeyOptions.allowCredentials) {
        publicKeyOptions.allowCredentials = publicKeyOptions.allowCredentials.map((cred) => ({
          ...cred,
          id: base64urlToBuffer(cred.id),
        }));
      }

      // Use the WebAuthn browser API to get the assertion
      const assertion = await window.navigator.credentials.get({
        publicKey: publicKeyOptions,
      });

      // Serialise the assertion for the server
      const assertionData = {
        id: assertion.id,
        rawId: bufferToBase64url(assertion.rawId),
        response: {
          authenticatorData: bufferToBase64url(assertion.response.authenticatorData),
          clientDataJSON: bufferToBase64url(assertion.response.clientDataJSON),
          signature: bufferToBase64url(assertion.response.signature),
          userHandle: assertion.response.userHandle
            ? bufferToBase64url(assertion.response.userHandle)
            : undefined,
        },
        type: assertion.type,
      };

      // Complete the login on the server
      const completeRes = await fetch('/api/admin/passkey/login/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginId: startData.loginId,
          assertion: assertionData,
        }),
      });
      const completeData = await completeRes.json();
      if (!completeRes.ok) {
        setError(completeData.error || 'Passkey sign-in failed.');
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch (err) {
      if (err?.name === 'NotAllowedError') {
        setError('Passkey sign-in was cancelled.');
      } else {
        setError('Unable to complete passkey sign-in. Try again or use your password.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function backToPassword() {
    setChallengeToken('');
    setCode('');
    setError('');
    setUseBackup(false);
  }

  const scene = loginScene(BRAND, new Date());

  return (
    <main id="main-content" className={`admin-login${BRAND.custom ? ' is-plain' : ''}`}>
      <section className="admin-login-art" style={scene ? { backgroundImage: `url(${scene.image})` } : undefined} aria-hidden={scene ? undefined : 'true'}>
        <div className="admin-login-art-shade" />
        {scene ? (
          <div className="admin-login-art-text">
            <span className="admin-login-eyebrow">Administration console</span>
            <p className="admin-login-headline">{scene.headline}</p>
            <p className="admin-login-sub">{scene.sub}</p>
          </div>
        ) : null}
      </section>
      <section className="admin-login-panel">
        <div className="admin-login-card">
          <AdminBrand signedIn={false} />
          {!challengeToken ? (
            <>
              <h1>Staff sign in</h1>
              <p className="lead">{BRAND.name} staff only. Sign in with your @{BRAND.staffDomain} account.</p>
              {notice && <p className="form-note-banner" role="status">{notice}</p>}

              <form onSubmit={handlePassword} className="admin-login-form">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <label htmlFor="password">Password</label>
                <div className="password-input-wrap">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={16} strokeWidth={2} /> : <Eye size={16} strokeWidth={2} />}
                  </button>
                </div>

                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" className="btn btn-primary admin-login-submit" disabled={submitting}>
                  {submitting ? 'Signing in…' : 'Sign in'}
                </button>
              </form>

              <div className="admin-login-divider">
                <span>or</span>
              </div>

              <button
                type="button"
                className="btn btn-secondary admin-login-passkey"
                onClick={handlePasskey}
                disabled={submitting}
              >
                Sign in with a passkey
              </button>

              <p className="admin-login-foot">
                <Link href="/admin/forgot-password">Forgot your password?</Link>
              </p>
            </>
          ) : (
            <>
              <h1>Enter your code</h1>
              <p className="lead">
                {useBackup
                  ? 'Enter one of your backup codes. Each works once.'
                  : 'The six-digit code from your authenticator app or Zoho Vault.'}
              </p>

              <form onSubmit={handleCode} className="admin-login-form">
                <label htmlFor="code">{useBackup ? 'Backup code (xxxxx-xxxxx)' : 'Six-digit code'}</label>
                <input
                  id="code"
                  type="text"
                  inputMode={useBackup ? 'text' : 'numeric'}
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  minLength={6}
                  maxLength={12}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  style={{ letterSpacing: useBackup ? 'normal' : '0.2em' }}
                />

                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" className="btn btn-primary admin-login-submit" disabled={submitting || code.trim().length < 6}>
                  {submitting ? 'Checking…' : 'Continue'}
                </button>

                <p className="form-note admin-login-foot">
                  <button type="button" className="admin-link-btn" onClick={() => { setUseBackup(!useBackup); setCode(''); setError(''); }}>
                    {useBackup ? 'Use my authenticator instead' : 'Use a backup code instead'}
                  </button>
                  {' · '}
                  <button type="button" className="admin-link-btn" onClick={backToPassword}>Back</button>
                </p>
              </form>
            </>
          )}
          <p className="admin-login-secure"><span aria-hidden="true">🔒</span> Every sign-in is recorded in the Audit log.</p>
        </div>
      </section>
    </main>
  );
}
