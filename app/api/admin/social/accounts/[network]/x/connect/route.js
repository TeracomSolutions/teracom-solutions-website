import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { xConnect } from '@/lib/api/adminSocial';

// Connect to X: the backend checks the OAuth 2.0 Client ID and secret are saved and returns the X sign-in
// address and the Callback URI, as {url, redirect_uri}. The segment carries the X account's id (or "x"); it
// is named [network] because Next.js allows only one name for a dynamic segment at this level.
export const POST = withAdminSession(async ({ token, params }) => {
  return NextResponse.json(await xConnect(token, params.network));
});
