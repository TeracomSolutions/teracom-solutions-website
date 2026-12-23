'use client';

// Sales > Returns (Robert, 13 December 2026): every return and its next step. Approve tells the customer how to
// send the goods back; Goods received raises the refund and its Zoho credit note. The money only goes back when
// a person presses Approve refund in Stripe on the order page.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ACTION_LABELS, STATUS_TONES, nextActions } from '@/lib/returnsView';

const money = (cents) => `$${((cents || 0) / 100).toFixed(2)}`;
const day = (iso) => (iso ? new Date(iso).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' }) : '');

function Step({ ret, onDone }) {
  const [note, setNote] = useState('');
  const [freight, setFreight] = useState(false);
  const [arrived, setArrived] = useState(() => (ret.lines || []).map((l) => ({ line_id: l.line_id, quantity: l.quantity, restock: true })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const actions = nextActions(ret);
  if (!actions.length) return null;

  async function run(action) {
    if (action === 'cancel' && !window.confirm('Cancel this return? The customer is emailed.')) return;
    setBusy(true);
    setError('');
    try {
      const body = action === 'received' ? { lines: arrived } : { note, refund_freight: freight };
      const res = await fetch(`/api/admin/returns/${encodeURIComponent(ret.id)}/${action}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'That did not work.');
      onDone(data.message || 'Done.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const set = (i, key, value) => setArrived((list) => list.map((a, j) => (j === i ? { ...a, [key]: value } : a)));

  return (
    <div className="return-step">
      {ret.status === 'requested' ? (
        <>
          <label className="form-label">Note to the customer (how to send it back, or why not)
            <textarea className="form-input" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <label className="marketing-check"><input type="checkbox" checked={freight} onChange={(e) => setFreight(e.target.checked)} /> Refund the freight too</label>
        </>
      ) : null}
      {ret.status === 'approved' ? (
        <table className="admin-table">
          <thead><tr><th>Item</th><th>Arrived</th><th>Back in stock</th></tr></thead>
          <tbody>
            {(ret.lines || []).map((l, i) => (
              <tr key={l.line_id}>
                <td>{l.name} <span className="admin-muted">{l.sku}</span></td>
                <td><input type="number" min={0} max={l.quantity} className="form-input" value={arrived[i]?.quantity ?? 0}
                  onChange={(e) => set(i, 'quantity', Math.max(0, Math.min(l.quantity, Math.floor(Number(e.target.value) || 0))))} /> of {l.quantity}</td>
                <td><input type="checkbox" checked={arrived[i]?.restock !== false} onChange={(e) => set(i, 'restock', e.target.checked)}
                  aria-label={`${l.name} can be sold again`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <p>
        {actions.map((a) => (
          <button key={a} type="button" className={a === 'cancel' || a === 'reject' ? 'btn btn-secondary' : 'btn btn-primary'}
            disabled={busy} onClick={() => run(a)}>{ACTION_LABELS[a]}</button>
        ))}
      </p>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </div>
  );
}

export default function AdminReturns({ returns = [], error = '' }) {
  const router = useRouter();
  const [notice, setNotice] = useState('');
  const done = (message) => {
    setNotice(message);
    router.refresh();
  };
  return (
    <>
      {notice ? <p className="form-success" role="status">{notice}</p> : null}
      {error ? <p className="form-error">{error}</p> : null}
      {!error && returns.length === 0 ? <p className="admin-muted">No returns yet.</p> : null}
      {returns.map((ret) => (
        <article key={ret.id} className="admin-card return-card">
          <header>
            <strong>Order {ret.order?.reference}</strong> {ret.order?.name || ret.order?.email || ''}{' '}
            <span className={`admin-badge admin-badge-${STATUS_TONES[ret.status] || 'muted'}`}>{ret.status_label}</span>{' '}
            <span className="admin-muted">asked {day(ret.created_at)} by {ret.source === 'customer' ? 'the customer' : 'staff'}</span>
          </header>
          <ul>{(ret.lines || []).map((l) => <li key={l.line_id}>{l.quantity} x {l.name} <span className="admin-muted">{l.sku}</span></li>)}</ul>
          <p><strong>Reason:</strong> {ret.reason}</p>
          {ret.decision_note ? <p><strong>Note to the customer:</strong> {ret.decision_note}</p> : null}
          {ret.received_lines ? (
            <p><strong>Received:</strong> {ret.received_lines.map((l) => `${l.quantity} x ${l.sku}${l.restock ? '' : ' (not back in stock)'}`).join(', ')}</p>
          ) : null}
          {ret.refund ? (
            <p><strong>Refund:</strong> {money(ret.refund.amount_cents)}, {ret.refund.status.replace(/_/g, ' ')}; credit note {ret.refund.zoho_creditnote_number || ret.refund.creditnote_status}.{' '}
              {ret.refund.status === 'awaiting_approval' || ret.refund.status === 'stripe_failed'
                ? <Link className="admin-link" href={`/admin/orders/${ret.order_id}`}>Approve the refund on the order</Link> : null}
              {ret.refund.status === 'approving' || ret.refund.status === 'stripe_unknown'
                ? <Link className="admin-link" href={`/admin/orders/${ret.order_id}`}>Check the refund on the order</Link> : null}
            </p>
          ) : null}
          {ret.refund_error ? <p className="form-error">{ret.refund_error}</p> : null}
          <Step ret={ret} onDone={done} />
        </article>
      ))}
    </>
  );
}
