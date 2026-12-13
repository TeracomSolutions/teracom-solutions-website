import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { CUSTOMER_ACCESS_TOKEN_COOKIE } from '@/lib/customerSession';
import { ApiError } from '@/lib/api/client';
import { requestReturn } from '@/lib/api/customerOrders';
import { cleanPicks } from '@/lib/returnsView';

export const dynamic = 'force-dynamic';

// A signed-in customer asks to return items from one of their own orders (the backend checks it is theirs).
export async function POST(req, { params }) {
  const token = (await cookies()).get(CUSTOMER_ACCESS_TOKEN_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  const { orderId } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === 'string' ? body.reason.slice(0, 1000) : '';
  try {
    return NextResponse.json(await requestReturn(token, orderId, { lines: cleanPicks(body.lines), reason }));
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 502;
    const error = status === 400 ? err.message
      : status === 401 || status === 403 ? 'Please sign in again.'
        : status === 404 ? 'That order was not found.' : 'Your request could not be sent just now. Please try again soon.';
    return NextResponse.json({ error }, { status: status === 400 || status === 401 || status === 404 ? status : 502 });
  }
}
