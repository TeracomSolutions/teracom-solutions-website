import { NextResponse } from 'next/server';
import { publicUrl } from '@/lib/publicUrl';

import { adminSessionToken } from '@/lib/adminApi';
import { xCallback } from '@/lib/api/adminSocial';
import { xReturnPath } from '@/lib/socialFormat';

// X sends the browser back here after the sign-in, with ?code=&state= (or ?error= when it was refused). This
// is the Callback URI to enter on the X app. The code and state go to the backend, which checks the state,
// swaps the code for tokens and answers with a redirect to the Social page; only that redirect's outcome is
// kept, on this site's own address (lib/socialFormat.js xReturnPath).
function back(req, path) {
  return NextResponse.redirect(publicUrl(path, req), 303);
}

export async function GET(req) {
  const token = await adminSessionToken();
  if (!token) return NextResponse.redirect(publicUrl('/admin/login', req));

  const query = new URL(req.url).searchParams;
  const code = query.get('code') || '';
  const state = query.get('state') || '';
  const error = query.get('error') || '';
  if (!error && (!code || !state)) return back(req, xReturnPath('/admin/social?x_error=X did not send a code back.'));

  try {
    return back(req, xReturnPath(await xCallback(token, { code, state, error })));
  } catch (err) {
    const message = err && err.message ? String(err.message) : 'X did not connect.';
    return back(req, xReturnPath(`/admin/social?${new URLSearchParams({ x_error: message })}`));
  }
}
