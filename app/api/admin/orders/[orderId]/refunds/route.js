import { NextResponse } from 'next/server';
import { withAdminSession } from '@/lib/adminApi';
import { createRefund, fetchRefunds } from '@/lib/api/adminRefunds';

// Refunds on one order. POST makes the refund and its Zoho credit note; no money moves until Approve.
export const GET = withAdminSession(async ({ token, params }) => NextResponse.json(await fetchRefunds(token, params.orderId)));

export const POST = withAdminSession(async ({ req, token, params }) => {
  const body = await req.json().catch(() => ({}));
  const lines = Array.isArray(body.lines)
    ? body.lines.slice(0, 200).map((l) => ({ line_id: String(l?.line_id || ''), quantity: Math.max(0, Math.floor(Number(l?.quantity) || 0)) }))
    : [];
  const reason = typeof body.reason === 'string' ? body.reason.slice(0, 500) : '';
  return NextResponse.json(await createRefund(token, params.orderId, { lines, freight: Boolean(body.freight), reason }));
});
