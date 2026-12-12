import { NextResponse } from 'next/server';
import { publicUrl } from '@/lib/publicUrl';

import { adminSessionToken } from '@/lib/adminApi';
import { finishAccountingConnect } from '@/lib/api/adminConnections';
import { CONNECT_KEYS, CONNECT_NAMES } from '@/lib/accountingPlatforms';

// Xero, MYOB, QuickBooks and the advertising platforms (Google Ads, eBay, Pinterest, LinkedIn, Snapchat, Reddit,
// TikTok) send the browser back here after the sign-in: this is the Redirect URI to enter in
// each platform's developer site (/api/admin/connections/xero/callback and so on). It carries ?code=&state=, plus
// ?realmId= from QuickBooks (the company) and ?businessId= from MYOB (the company file), or ?error= when access
// was refused. The backend checks the state and swaps the code for the lasting token.
function back(req, key, outcome, reason) {
  const url = publicUrl('/admin/connections', req);
  url.searchParams.set(key, outcome);
  if (reason) url.searchParams.set('reason', reason.slice(0, 200));
  return NextResponse.redirect(url);
}

export async function GET(req, ctx) {
  const { key } = await ctx.params;
  if (!CONNECT_KEYS.includes(key)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const token = await adminSessionToken();
  if (!token) return NextResponse.redirect(publicUrl('/admin/login', req));

  const name = CONNECT_NAMES[key];
  const query = new URL(req.url).searchParams;
  if (query.get('error')) return back(req, key, 'failed', `${name} access was not approved.`);
  // TikTok's advertiser sign-in sends ?auth_code= instead of ?code= (TikTok Business API SDK, 29 Nov 2026).
  const code = query.get('code') || query.get('auth_code') || '';
  const state = query.get('state') || '';
  if (!code || !state) return back(req, key, 'failed', `${name} did not send a code back.`);

  try {
    await finishAccountingConnect(token, key, {
      code,
      state,
      realm_id: query.get('realmId') || '',
      business_id: query.get('businessId') || '',
    });
  } catch (err) {
    const detail = err?.details?.body?.detail;
    return back(req, key, 'failed', typeof detail === 'string' ? detail : `${name} did not connect.`);
  }
  return back(req, key, 'connected');
}
