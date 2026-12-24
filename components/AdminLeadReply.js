'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { formatDateTime } from '@/lib/adminFormat';
import { replyBoxRows } from '@/lib/leadOriginal';

// Admin -> Leads: Tera's draft reply to one enquiry (Robert, 2026-10-05).
// Staff read it, change it if they like, and send it to the person by email,
// or discard it, or ask Tera to draft again. Nothing is emailed until Send.
// For a callback request the draft is notes for whoever rings back.
async function call(url, method, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.detail || 'That did not work.');
  return data;
}

// Set the box to the exact height of its text (borders included).
function fitReplyBox(box) {
  if (!box) return;
  box.style.height = 'auto';
  box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`;
}

export default function AdminLeadReply({ lead, onChange }) {
  const draft = lead.draft;
  const isCallback = lead.inquiry_type === 'callback';
  const [text, setText] = useState(draft?.draft_text || '');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const boxRef = useRef(null);
  const base = `/api/admin/leads/${encodeURIComponent(lead.id)}`;

  // The box is as tall as its text, across the full width: nothing is cut off and
  // nothing scrolls inside it (Robert, 9 December 2026). It is measured again when the
  // text changes and whenever its width changes (a narrower window wraps more lines).
  useLayoutEffect(() => {
    fitReplyBox(boxRef.current);
  }, [text]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    let width = box.clientWidth;
    const refit = () => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      fitReplyBox(box);
    };
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(refit);
      observer.observe(box);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', refit);
    return () => window.removeEventListener('resize', refit);
  }, [draft?.status]);

  async function run(label, work) {
    setBusy(label);
    setError('');
    try {
      await work();
      onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
      setConfirming(false);
    }
  }

  if (draft?.status === 'sent') {
    return (
      <div className="lead-reply">
        <p className="admin-muted">
          Reply sent {formatDateTime(draft.sent_at)}{draft.edited ? ", changed from Tera's draft" : ', as Tera drafted it'}.
        </p>
        <p className="lead-reply-text">{draft.sent_text}</p>
      </div>
    );
  }

  // Claimed by a send and not answered yet. It stays here if the server stopped part-way.
  if (draft?.status === 'sending') {
    return (
      <div className="lead-reply">
        <p className="admin-muted">
          This reply is being sent; press Refresh to see how it went. If it still says this after a few minutes, it is not
          known whether the email went, so ask {lead.email} or check the mail server before writing again.
        </p>
        <p className="lead-reply-text">{draft.sent_text}</p>
      </div>
    );
  }

  // Send is off while Tera is writing, so a draft cannot land on top of a reply. The box is read only
  // too: Discard and Refresh start this box again, so words typed now would be lost.
  const drafting = draft?.status === 'drafting';

  return (
    <div className="lead-reply">
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {draft?.status === 'drafting' ? (
        <p className="admin-muted">Tera is writing a draft. It takes up to a couple of minutes; press Refresh to see it. To write the reply yourself, discard the draft first.</p>
      ) : null}
      {draft?.status === 'failed' ? (
        <p className="admin-muted">Tera could not draft this one: {draft.error}</p>
      ) : null}
      {draft?.status === 'discarded' ? <p className="admin-muted">Draft discarded.</p> : null}
      {!draft ? <p className="admin-muted">No draft yet. Write a reply yourself, or ask Tera for one.</p> : null}

      <label className="lead-reply-label" htmlFor={`reply-${lead.id}`}>
        {isCallback ? 'Notes for the call' : `Reply to ${lead.email}`}
        {draft?.model ? <span className="admin-muted"> (drafted by {draft.model})</span> : null}
      </label>
      <textarea
        id={`reply-${lead.id}`}
        ref={boxRef}
        className="lead-reply-box"
        rows={replyBoxRows(text, isCallback ? 6 : 10)}
        value={text}
        readOnly={drafting}
        onChange={(e) => setText(e.target.value)}
        placeholder={isCallback ? 'What to cover on the call.' : 'Write the reply to send.'}
      />
      {draft?.sources?.length ? (
        <p className="admin-muted lead-reply-sources">From: {draft.sources.map((s) => s.title).join('; ')}</p>
      ) : null}

      <div className="admin-actions">
        {!isCallback ? (
          confirming ? (
            <>
              <span className="admin-muted">Email this to {lead.email}?</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={Boolean(busy) || drafting}
                onClick={() => run('send', () => call(`${base}/reply`, 'POST', { text }))}
              >
                {busy === 'send' ? 'Sending…' : 'Yes, send it'}
              </button>
              <button type="button" className="admin-link-btn" onClick={() => setConfirming(false)}>No</button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy) || drafting || !text.trim()} onClick={() => setConfirming(true)}>
              Send reply
            </button>
          )
        ) : null}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={Boolean(busy) || drafting}
          onClick={() => run('draft', () => call(`${base}/draft`, 'POST'))}
        >
          {busy === 'draft' ? 'Asking Tera…' : draft ? 'Draft again' : 'Ask Tera for a draft'}
        </button>
        {draft && draft.status !== 'discarded' ? (
          <button type="button" className="admin-link-btn" disabled={Boolean(busy)} onClick={() => run('discard', () => call(`${base}/draft`, 'DELETE'))}>
            Discard draft
          </button>
        ) : null}
      </div>
    </div>
  );
}