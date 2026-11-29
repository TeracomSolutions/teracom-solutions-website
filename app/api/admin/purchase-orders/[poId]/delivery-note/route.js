import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { BACKEND_API_URL } from '@/lib/config';

const ID = /^[0-9a-f-]{36}$/;

// Our delivery note for a purchase order (backend 1.94.0), passed through to open in the browser.
export const GET = withAdminSession(async ({ token, params }) => {
  if (!ID.test(params.poId)) return NextResponse.json({ error: 'Unknown purchase order.' }, { status: 404 });
  const url = `${BACKEND_API_URL.replace(/[/]$/, '')}/staff/purchase-orders/${params.poId}/delivery-note.pdf`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!response.ok) return NextResponse.json({ error: 'The delivery note could not be made.' }, { status: response.status || 502 });
  return new NextResponse(response.body, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': response.headers.get('content-disposition') || 'inline; filename="delivery-note.pdf"',
      'Cache-Control': 'no-store',
    },
  });
});
