// Admin -> Leads -> Enquiries: what the person actually sent, shown in full above Tera's
// draft when an enquiry is opened, so it is read before the draft goes (Robert, 9 December
// 2026). Server or client.
//
// Every form on this website sends the person's full text to the backend as `message`
// (app/api/leads, app/api/requests, app/api/account-application, the Estimator and site
// plan quotes), so for those the stored message is the original. A "Reply to our email"
// enquiry is made by staff pressing They replied on the lead finder's Emails tab: its
// message is the note they typed there, not the person's email, so it is not shown as
// their words. When the backend sends `subject` with a lead it is shown; otherwise the
// subject is the enquiry type.

import { inquiryLabel } from './adminFormat.js';

const REQUEST_FORMS = new Set(['service_request', 'password_reset']);
const CHAT = new Set(['tera_question', 'callback']);

// Where the enquiry came from, in words.
export function leadSourceLabel(inquiryType) {
  if (inquiryType === 'outbound_reply') return 'Email reply to us';
  if (CHAT.has(inquiryType)) return 'Ask Tera chat';
  if (REQUEST_FORMS.has(inquiryType)) return 'Submit a request form';
  if (inquiryType === 'account_application') return 'Account application form';
  return 'Website contact form';
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// The original message for one enquiry: who sent it, when, the subject, the full text,
// and whether the original is available at all. When it is not, `missing` says why in
// plain words and `staffNote` carries any note that was stored instead.
export function leadOriginal(lead) {
  const item = lead || {};
  const inquiryType = item.inquiry_type;
  const name = clean(item.name);
  const email = clean(item.email);
  const company = clean(item.company);
  const subject = clean(item.subject) || inquiryLabel(inquiryType);
  const stored = typeof item.message === 'string' ? item.message.replace(/\s+$/, '') : '';
  const base = {
    from: [name || email || 'Unknown sender', company].filter(Boolean).join(', '),
    email,
    receivedAt: item.created_at || null,
    subject,
    source: leadSourceLabel(inquiryType),
  };

  if (inquiryType === 'outbound_reply') {
    return {
      ...base,
      available: false,
      body: '',
      staffNote: stored.trim() ? stored : '',
      missing: 'Their email itself is not stored for a reply to our email. Read it in the mailbox before you send the draft.',
    };
  }

  if (!stored.trim()) {
    return {
      ...base,
      available: false,
      body: '',
      staffNote: '',
      missing: 'The original message is not available: nothing was stored with this enquiry.',
    };
  }

  return { ...base, available: true, body: stored, staffNote: '', missing: '' };
}

// How many rows the reply box starts with: every line of the text plus one, never fewer
// than the minimum, so the whole draft shows before the page measures it (the box then
// grows to its exact height in the browser; nothing scrolls inside it).
export function replyBoxRows(text, minRows = 10) {
  const value = typeof text === 'string' ? text : '';
  const lines = value === '' ? 0 : value.split('\n').length;
  return Math.max(minRows, lines + 1);
}
