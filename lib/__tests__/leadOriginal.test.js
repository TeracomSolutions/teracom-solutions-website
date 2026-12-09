import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  REPLY_EMAIL_MARK, REPLY_NOTE_MARK, REPLY_NOTE_MAX,
  leadOriginal, leadSourceLabel, parseReplyNote, replyBoxRows, replyNote,
} from '../leadOriginal.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const LONG = ['Hi team,', '', 'We run four sites in Frankston and need the cameras looked at. '.repeat(40), '', 'Thanks,', 'Jordan'].join('\n');

test('the original message is the full text the person sent, with sender, date and subject', () => {
  const original = leadOriginal({
    name: 'Jordan Lee', company: 'Acme Strata', email: 'jordan@example.com',
    created_at: '2026-12-09T01:00:00Z', inquiry_type: 'contact_sales', message: LONG,
  });
  assert.equal(original.available, true);
  assert.equal(original.body, LONG, 'nothing is cut from the message');
  assert.equal(original.from, 'Jordan Lee, Acme Strata');
  assert.equal(original.email, 'jordan@example.com');
  assert.equal(original.receivedAt, '2026-12-09T01:00:00Z');
  assert.equal(original.subject, 'Enquiry: Contact sales', 'the fallback subject says it is the enquiry type');
  assert.equal(original.source, 'Website contact form');
  assert.equal(original.missing, '');
});

test('a subject stored with the enquiry is shown instead of the enquiry type', () => {
  const original = leadOriginal({ name: 'Sam', email: 's@example.com', inquiry_type: 'store', subject: '  Quote for 12 cameras ', message: 'Hello' });
  assert.equal(original.subject, 'Quote for 12 cameras');
});

test('an older enquiry with nothing stored says plainly the original is not available', () => {
  for (const message of [undefined, null, '', '   \n ']) {
    const original = leadOriginal({ name: 'Old', email: 'old@example.com', inquiry_type: 'platform_question', message });
    assert.equal(original.available, false);
    assert.equal(original.body, '');
    assert.match(original.missing, /not available/);
  }
});

test('an older reply to our email does not pass the staff note off as the person\'s words', () => {
  const original = leadOriginal({ name: 'Pat', email: 'pat@example.com', inquiry_type: 'outbound_reply', message: 'Said call next week' });
  assert.equal(original.available, false);
  assert.equal(original.staffNote, 'Said call next week');
  assert.match(original.missing, /not stored/);
  assert.equal(original.source, 'Email reply to us');
});

test('They replied stores their email, its subject and the staff note apart', () => {
  const email = 'Hi,\n\nYes please, send a quote for 12 cameras.\n\nPat';
  const note = replyNote({ subject: '  Re: Cameras for   your sites ', email: `\n${email}\n\n`, note: ' wants a call ' });
  assert.ok(note.startsWith(`${REPLY_EMAIL_MARK}\nSubject: Re: Cameras for your sites\n\n`));
  assert.ok(note.endsWith(`\n\n${REPLY_NOTE_MARK}\nwants a call`));
  assert.deepEqual(parseReplyNote(note), { email, subject: 'Re: Cameras for your sites', note: 'wants a call' });

  const bare = replyNote({ subject: '', email, note: '' });
  assert.deepEqual(parseReplyNote(bare), { email, subject: '', note: '' });
});

test('They replied with no email pasted sends just the note, as before', () => {
  assert.equal(replyNote({ subject: 'Re: x', email: '   ', note: ' call Tuesday ' }), 'call Tuesday');
  assert.equal(replyNote({}), '');
  assert.deepEqual(parseReplyNote('call Tuesday'), { email: '', subject: '', note: 'call Tuesday' });
  assert.deepEqual(parseReplyNote(null), { email: '', subject: '', note: '' });
});

test('a reply to our email with their email stored shows it in full as what they sent', () => {
  const email = 'Thanks for writing.\n\n'.concat('We look after 30 buildings. '.repeat(30)).trim();
  const original = leadOriginal({
    name: 'Pat', email: 'pat@example.com', inquiry_type: 'outbound_reply', created_at: '2026-12-09T02:00:00Z',
    message: replyNote({ subject: 'Re: Cameras for your sites', email, note: 'Keen, call Tuesday' }),
  });
  assert.equal(original.available, true);
  assert.equal(original.body, email, 'nothing is cut from their email');
  assert.equal(original.subject, 'Re: Cameras for your sites');
  assert.equal(original.staffNote, 'Keen, call Tuesday');
  assert.equal(original.missing, '');

  const noSubject = leadOriginal({ inquiry_type: 'outbound_reply', message: replyNote({ email: 'Yes please' }) });
  assert.equal(noSubject.body, 'Yes please');
  assert.equal(noSubject.subject, 'Enquiry: Reply to our email');
  assert.equal(noSubject.staffNote, '');
});

test('the lead finder sends their pasted email with They replied, within the note limit', () => {
  const finder = read('components/AdminLeadFinder.js');
  assert.match(finder, /replyNote\(\{ subject: theirSubject, email: theirEmail, note \}\)/);
  assert.match(finder, /\/replied`, 'POST', \{ note: replied \}/);
  assert.match(finder, /disabled=\{Boolean\(busy\) \|\| tooLong\}/);
  assert.equal(REPLY_NOTE_MAX, 2000);
});

test('a missing name falls back to the email address, and a missing lead does not throw', () => {
  assert.equal(leadOriginal({ email: 'x@example.com', message: 'hi' }).from, 'x@example.com');
  assert.equal(leadOriginal(null).from, 'Unknown sender');
  assert.equal(leadOriginal(null).available, false);
});

test('each kind of enquiry names where it came in', () => {
  assert.equal(leadSourceLabel('service_request'), 'Submit a request form');
  assert.equal(leadSourceLabel('tera_question'), 'Ask Tera chat');
  assert.equal(leadSourceLabel('callback'), 'Ask Tera chat');
  assert.equal(leadSourceLabel('account_application'), 'Account application form');
  assert.equal(leadSourceLabel('demo_request'), 'Website contact form');
});

test('the reply box starts tall enough for every line of the draft', () => {
  assert.equal(replyBoxRows('', 10), 10);
  assert.equal(replyBoxRows(undefined, 6), 6);
  assert.equal(replyBoxRows('one\ntwo', 10), 10);
  const long = Array.from({ length: 25 }, (_, i) => `Line ${i + 1}`).join('\n');
  assert.equal(replyBoxRows(long, 10), 26);
});

test('the opened enquiry shows what they sent above the draft reply', () => {
  const table = read('components/AdminLeadsTable.js');
  const original = table.indexOf('<LeadOriginal lead={lead} />');
  const reply = table.indexOf('<AdminLeadReply');
  assert.ok(original !== -1, 'the original message is in the opened enquiry');
  assert.ok(reply !== -1 && original < reply, 'the original message comes before the draft');
});

test('the opened enquiry and the draft box use the full width and grow to fit their text', () => {
  const css = read('app/globals.css');
  const rule = (selector) => {
    const at = css.indexOf(`${selector} {`);
    assert.ok(at !== -1, `missing ${selector}`);
    return css.slice(at, css.indexOf('}', at));
  };
  assert.doesNotMatch(rule('.lead-reply'), /max-width/);
  assert.match(rule('.lead-reply'), /width: 100%/);
  assert.match(rule('.lead-reply-box'), /width: 100%/);
  assert.match(rule('.lead-reply-box'), /max-width: none/);
  assert.doesNotMatch(rule('.lead-reply-box'), /max-height/);
  assert.match(rule('.lead-original'), /width:100%/);
  assert.doesNotMatch(rule('.lead-original'), /max-(width|height)/);
  assert.match(rule('.lead-original-text'), /pre-wrap/);

  const reply = read('components/AdminLeadReply.js');
  assert.match(reply, /rows=\{replyBoxRows\(text/);
  assert.match(reply, /scrollHeight/);
  assert.match(reply, /ResizeObserver/, 'the box is measured again when its width changes');
});
