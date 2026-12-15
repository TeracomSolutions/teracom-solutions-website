// Delete a passkey by id.
import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { removePasskey } from '@/lib/api/adminPasskeys';

export const DELETE = withAdminSession(async ({ token, params }) => {
  try {
    await removePasskey(token, params.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Could not remove passkey.' },
      { status: err.status || 500 }
    );
  }
});
