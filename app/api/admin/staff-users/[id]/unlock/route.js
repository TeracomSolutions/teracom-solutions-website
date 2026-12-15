// Unlock a locked-out staff user account.
import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { unlockStaffUser } from '@/lib/api/adminStaffUsers';

export const POST = withAdminSession(async ({ token, params }) => {
  const data = await unlockStaffUser(token, params.id);
  return NextResponse.json(data);
});
