// Complete a passkey login. Exchanges the assertion for a session.
import { NextResponse } from 'next/server';

import { passkeyLoginComplete } from '@/lib/api/adminPasskeys';
import { setSessionCookie } from '@/lib/adminSession';

export async function POST(request) {
  try {
    const body = await request.json();
    const clientIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
    const data = await passkeyLoginComplete(body.loginId, body.assertion, clientIp);

    // Set the session cookie on successful login
    if (data.session_token) {
      const response = NextResponse.json({ ok: true });
      setSessionCookie(response, data.session_token);
      return response;
    }

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Passkey sign-in failed.' },
      { status: err.status || 500 }
    );
  }
}
