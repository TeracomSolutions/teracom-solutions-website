// Start registration for a new passkey. Returns WebAuthn options.
import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { passkeyRegistrationStart } from '@/lib/api/adminPasskeys';

export const POST = withAdminSession(async ({ token }) => {
  try {
    const data = await passkeyRegistrationStart(token);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Could not start passkey registration.' },
      { status: err.status || 500 }
    );
  }
});
