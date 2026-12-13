import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { fetchReturns } from '@/lib/api/adminReturns';

// Sales > Returns: every return, newest first (optionally one status).
export const GET = withAdminSession(async ({ req, token }) => {
  const status = new URL(req.url).searchParams.get('status') || '';
  return NextResponse.json(await fetchReturns(token, /^[a-z_]{1,20}$/.test(status) ? status : ''));
});
