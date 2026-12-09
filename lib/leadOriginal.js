// Admin -> Leads -> Enquiries: what the person actually sent, shown in full above Tera's
// draft when an enquiry is opened, so it is read before the draft goes (Robert, 9 December
// 2026). Server or client.
//
// Every form on this website sends the person's full text to the backend as `message`
// (app/api/leads, app/api/requests, app/api/account-application, the Estimator and site
// plan quotes), so for those the stored message is the original. A "Reply to our email"
// enquiry is made by staff pressing They replied on the lead finder's Emails tab. From
// 9 December 2026 they paste the person's email there, and it is stored in the enquiry's
// message under REPLY_EMAIL_MARK, with any staff note after REPLY_NOTE_MARK (replyNote
// below); the backend keeps the `note` it is sent as the message, so nothing changes
// there. Older ones hold only the staff note, which is never shown as the person's words.
// When the backend sends `subject` with a lead it is shown; otherwise the subject says it
// is the enquiry type.

import { inquiryLabel } from './adminFormat.js';

export const REPLY_EMAIL_MARK = '--- Their email ---';
export const REPLY_NOTE_MARK = '--- Staff note ---';
// The lead finder's note has always been capped at 2000 characters; the pasted email and
// the staff note share it.
export const REPLY_NOTE_MAX = 2000;

// What They replied sends as `note`: the person's email (with its subject) and the staff
// note, kept apart so the email can be shown as the original. No email: just the note.
export function replyNote({ subject, email, note } = {}) {
  const words = typeof email === 'string' ? email.replace(/\s+$/, '').replace(/^\s*\n/, '') : '';
  const staff = typeof note === 'string' ? note.trim() : '';
  if (!words.trim()) return staff;
  const title = typeof subject === 'string' ? subject.replace(/\s+/g, ' ').trim() : '';
  const head = `${REPLY_EMAIL_MARK}\n${title ? `Subject: ${title}\n` : ''}\n${words}`;
  return staff ? `${head}\n\n${REPLY_NOTE_MARK}\n${staff}` : head;
}

// The other way: a stored reply note split into the person's email, its subject and the
// staff note. Anything not in that form is a staff note (enquiries made before it).
export function parseReplyNote(stored) {
  const text = typeof stored === 'string' ? stored.replace(/\s+$/, '') : '';
  if (!text.startsWith(`${REPLY_EMAIL_MARK}\n`)) return { email: '', subject: '', note: text.trim() };
  let rest = text.slice(REPLY_EMAIL_MARK.length + 1);
  let note = '';
  const split = rest.lastIndexOf(`\n\n${REPLY_NOTE_MARK}\n`);
  if (split !== -1) {
    note = rest.slice(split + REPLY_NOTE_MARK.length + 3).trim();
    rest = rest.slice(0, split);
  }
  let subject = '';
  const line = /^Subject: (.*)\n/.exec(rest);
  if (line) {
    subject = line[1].trim();
    rest = rest.slice(line[0].length);
  }
  return { email: rest.replace(/^\n/, '').replace(/\s+$/, ''), subject, note };
}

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
  // No subject stored: say it is the enquiry type, so it is not read as their own subject line.
  const subject = clean(item.subject) || `Enquiry: ${inquiryLabel(inquiryType)}`;
  const stored = typeof item.message === 'string' ? item.message.replace(/\s+$/, '') : '';
  const base = {
    from: [name || email || 'Unknown sender', company].filter(Boolean).join(', '),
    email,
    receivedAt: item.created_at || null,
    subject,
    source: leadSourceLabel(inquiryType),
  };

  if (inquiryType === 'outbound_reply') {
    const reply = parseReplyNote(stored);
    if (reply.email.trim()) {
      return {
        ...base,
        subject: clean(item.subject) || reply.subject || base.subject,
        available: true,
        body: reply.email,
        staffNote: reply.note,
        missing: '',
      };
    }
    return {
      ...base,
      available: false,
      body: '',
      staffNote: reply.note,
      missing: 'Their email was not pasted in when this enquiry was made, so it is not stored. Read it in the mailbox before you send the draft.',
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
