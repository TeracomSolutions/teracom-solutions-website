// Start a passkey login flow. Returns WebAuthn options for the browser.
import { NextResponse } from 'next/server';

import { passkeyLoginStart } from '@/lib/api/adminPasskeys';

export async function POST(request) {
  try {
    const clientIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
    const data = await passkeyLoginStart(clientIp);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Could not start passkey sign-in.' },
      { status: err.status || 500 }
    );
  }
}
