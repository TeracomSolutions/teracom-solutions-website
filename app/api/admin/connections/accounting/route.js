import { NextResponse } from 'next/server';

import { withAdminSession } from '@/lib/adminApi';
import { fetchAccountingSummary } from '@/lib/api/adminConnections';

// What the chosen accounting package can do, whether orders go to it yet, and when its sign-in expires.
export const GET = withAdminSession(async ({ token }) => NextResponse.json(await fetchAccountingSummary(token)));
