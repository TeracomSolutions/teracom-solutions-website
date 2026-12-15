// Complete registration of a new passkey.
import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { passkeyRegistrationComplete } from '@/lib/api/adminPasskeys';

export const POST = withAdminSession(async ({ req, token }) => {
  try {
    const body = await req.json();
    const data = await passkeyRegistrationComplete(
      token,
      body.registrationId,
      body.credential,
      body.displayName
    );
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Could not complete passkey registration.' },
      { status: err.status || 500 }
    );
  }
});
