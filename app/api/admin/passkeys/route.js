// List passkeys for the current user.
import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { listPasskeys } from '@/lib/api/adminPasskeys';

export const GET = withAdminSession(async ({ token }) => {
  try {
    const passkeys = await listPasskeys(token);
    return NextResponse.json(passkeys || []);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Could not load passkeys.' },
      { status: err.status || 500 }
    );
  }
});
