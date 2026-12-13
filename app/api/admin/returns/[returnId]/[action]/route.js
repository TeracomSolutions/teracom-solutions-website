import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { returnAction } from '@/lib/api/adminReturns';
import { RETURN_ACTIONS, actionBody } from '@/lib/returnsView';

// One step on a return. "received" raises the refund and its Zoho credit note; no money moves until a person
// presses Approve refund in Stripe on the order page.
export const POST = withAdminSession(async ({ req, token, params }) => {
  if (!RETURN_ACTIONS.includes(params.action)) return NextResponse.json({ error: 'Unknown action.' }, { status: 404 });
  const form = await req.json().catch(() => ({}));
  return NextResponse.json(await returnAction(token, params.returnId, params.action, actionBody(params.action, form)));
});
