// Platform security settings for sign-in (failed sign-in lockout, passkey requirements).
import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { backendFetch } from '@/lib/api/client';

const ALLOWED_FIELDS = ['max_failed_attempts', 'lock_minutes', 'require_passkeys_for_admins'];

function sanitise(data) {
  const result = {};
  for (const key of ALLOWED_FIELDS) {
    if (key in data) result[key] = data[key];
  }
  return result;
}

export const GET = withAdminSession(async ({ token }) => {
  try {
    const data = await backendFetch('/admin/security/settings', { token });
    return NextResponse.json(sanitise(data));
  } catch (err) {
    // Propagate session errors so withAdminSession can handle them;
    // for other failures return a generic error.
    if (err.status === 401 || err.status === 403) throw err;
    return NextResponse.json(
      { error: 'Unable to load security settings.' },
      { status: 502 }
    );
  }
});

export const POST = withAdminSession(async ({ req, token }) => {
  const body = await req.json();

  try {
    const data = await backendFetch('/admin/security/settings', {
      method: 'POST',
      token,
      body,
    });
    return NextResponse.json({ ...sanitise(data), message: 'Settings saved.' });
  } catch (err) {
    // Propagate session errors so withAdminSession can handle them (401/403).
    if (err.status === 401 || err.status === 403) throw err;
    console.error('[admin/security/settings] POST failed:', err.message);
    return NextResponse.json(
      { error: err.message || 'Unable to save security settings.' },
      { status: err.status || 502 }
    );
  }
});
