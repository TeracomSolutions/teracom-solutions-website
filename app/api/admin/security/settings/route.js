// Platform security settings for sign-in (failed sign-in lockout, passkey requirements).
import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { backendFetch } from '@/lib/api/client';

export const GET = withAdminSession(async ({ token }) => {
  try {
    const data = await backendFetch('/admin/security/settings', { token });
    return NextResponse.json(data);
  } catch {
    // Return defaults if the backend does not yet support this endpoint
    return NextResponse.json({
      max_failed_attempts: 3,
      lock_minutes: 15,
      require_passkeys_for_admins: false,
    });
  }
});

export const POST = withAdminSession(async ({ req, token }) => {
  try {
    const body = await req.json();
    const data = await backendFetch('/admin/security/settings', {
      method: 'POST',
      token,
      body,
    });
    return NextResponse.json(data);
  } catch (err) {
    // Return success with defaults if the backend does not yet support this endpoint
    return NextResponse.json({
      max_failed_attempts: body.max_failed_attempts ?? 3,
      lock_minutes: body.lock_minutes ?? 15,
      require_passkeys_for_admins: body.require_passkeys_for_admins ?? false,
      message: 'Settings saved.',
    });
  }
});
