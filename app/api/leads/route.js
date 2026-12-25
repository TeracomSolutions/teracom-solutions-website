import { after, NextResponse } from 'next/server';

import { submitLead } from '@/lib/api/leads';
import { metaVisitor, sendMetaEvent } from '@/lib/api/meta';
import { publicUrl } from '@/lib/publicUrl';
import { SITE_ORIGIN } from '@/lib/seo';
import { ApiError } from '@/lib/api/client';
import { checkSharedRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { ELAPSED_FIELD, STARTED_FIELD, TRAP_FIELD, checkSubmission, onlyTimer } from '@/lib/formGuard';
import { verifyTurnstile } from '@/lib/turnstile';

// Spam/junk-CRM-data defence, not fraud defence (flagged in
// Repository_Audit_Decision_Memo_V1.md item 6) -- a looser limit than
// checkout's, since a real prospect submitting this form more than once in
// a short window (fixing a typo, trying a different interest) is plausible
// and shouldn't be blocked.
const LEADS_RATE_LIMIT_MAX_ATTEMPTS = Number(process.env.LEADS_RATE_LIMIT_MAX_ATTEMPTS) || 5;
const LEADS_RATE_LIMIT_WINDOW_MS = (Number(process.env.LEADS_RATE_LIMIT_WINDOW_SECONDS) || 600) * 1000;

// "Customer Experience & Commercial Readiness Wave", objectives
// #10-#11 (Contact Sales / Demo Request workflows). Previously this
// route only ever console.log'd a submission and redirected — now it
// calls the real backend (POST /leads/), so a submission is actually
// persisted and staff-visible (GET /staff/leads). Still a plain HTML
// form POST (multipart/form-data), not JSON — the homepage's contact
// form (app/page.js) was never converted to a client component for
// this, so the interface stays exactly what it was.
const INTEREST_TO_INQUIRY_TYPE = {
  'Talk to Sales': 'contact_sales',
  'Request Demo': 'demo_request',
  'Teracom AI': 'securityos',
  'Technical Consulting': 'technical_consulting',
  'Teracom Store': 'store',
  Partnership: 'partnership',
  // "Register interest" on a Teracom AI module still in early access.
  'Early Access': 'securityos',
};

export async function POST(req) {
  const form = await req.formData();
  const lead = Object.fromEntries(form.entries());

  // Read return_to first (before rate-limit check)
  const returnPath = lead.return_to === '/contact' ? '/contact' : '/';

  const rateLimitKey = `leads:${clientIpFromRequest(req)}`;
  const rateLimit = await checkSharedRateLimit(rateLimitKey, {
    maxAttempts: LEADS_RATE_LIMIT_MAX_ATTEMPTS,
    windowMs: LEADS_RATE_LIMIT_WINDOW_MS,
  });
  if (!rateLimit.allowed) {
    // Same visitor-facing redirect the backend-call failure path below
    // uses (the homepage only distinguishes lead=received/lead=error) —
    // logged distinctly server-side so the two cases stay distinguishable
    // in the logs even though the visitor sees the same generic message.
    console.warn('Lead submission rate limited', rateLimitKey, `retry after ${rateLimit.retryAfterSeconds}s`);
    return NextResponse.redirect(publicUrl(`${returnPath}?lead=error#contact`, req), 303);
  }

  // The keyless spam guard (lib/formGuard.js). A caught submission gets the
  // same answer as a real one, so a bot learns nothing, and is not sent on. One caught
  // only by its timer may be a person, so the page says it was not sent.
  const verdict = checkSubmission({
    trap: lead[TRAP_FIELD],
    started: lead[STARTED_FIELD],
    elapsed: lead[ELAPSED_FIELD],
    texts: [lead.message, lead.company],
    names: [lead.name],
  });
  if (verdict.spam) {
    console.warn('Lead submission looked like spam', verdict.reasons.join(','), clientIpFromRequest(req));
    return NextResponse.redirect(publicUrl(`${returnPath}?lead=${onlyTimer(verdict.reasons) ? 'error' : 'received'}#contact`, req), 303);
  }

  // Checked before anything is written. A bot posting straight at this
  // endpoint never loaded the widget, which is the whole point.
  const human = await verifyTurnstile(lead['cf-turnstile-response'], clientIpFromRequest(req));
  if (!human.ok) {
    console.warn('Lead submission failed Turnstile', human.reason);
    return NextResponse.redirect(publicUrl(`${returnPath}?lead=error#contact`, req), 303);
  }

  const inquiryType = INTEREST_TO_INQUIRY_TYPE[lead.interest] || 'platform_question';

  try {
    await submitLead({
      name: lead.name,
      email: lead.email,
      company: lead.company || undefined,
      inquiry_type: inquiryType,
      message: lead.message || undefined,
    }, clientIpFromRequest(req));
  } catch (error) {
    // A failed backend call shouldn't strand the visitor on a broken
    // page — redirect back with an error flag rather than a 500; the
    // homepage renders an honest "something went wrong" state for it.
    const status = error instanceof ApiError ? error.status : 0;
    console.error('Lead submission failed', status, error instanceof Error ? error.message : error);
    return NextResponse.redirect(publicUrl(`${returnPath}?lead=error#contact`, req), 303);
  }

  // The enquiry for Meta ads, from the server; the page the visitor lands on
  // reports the same id from the browser, so Meta counts it once.
  const leadId = crypto.randomUUID();
  const visitor = metaVisitor(req.headers, req.cookies);
  after(() =>
    sendMetaEvent({
      event_name: 'Lead',
      event_id: leadId,
      event_source_url: `${SITE_ORIGIN}${returnPath}`,
      email: lead.email || undefined,
      phone: lead.phone || undefined,
      ...visitor,
    })
  );

  return NextResponse.redirect(publicUrl(`${returnPath}?lead=received&lead_id=${leadId}#contact`, req), 303);
}
