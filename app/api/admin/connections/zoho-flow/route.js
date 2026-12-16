import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { fetchZohoFlow, saveZohoFlow } from '@/lib/api/adminZohoFlow';
import { FlowRequest } from '@/lib/zohoFlowSchema';

export const GET = withAdminSession(async ({ token }) => NextResponse.json(await fetchZohoFlow(token)));

export const PUT = withAdminSession(async ({ req, token }) => {
  const parsed = FlowRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'That setting was not understood.' }, { status: 400 });
  }
  return NextResponse.json(await saveZohoFlow(token, parsed.data));
});
