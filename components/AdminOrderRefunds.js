'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { cents } from '@/lib/orderView';
import { formatDateTime } from '@/lib/adminFormat';
import {
  creditNoteLabel, fullPicks, plannedCents, refundButtons, refundStatusLabel, refundStatusTone, unsettledButtons, zohoRefundLabel,
} from '@/lib/refundView';

// Refunds on the order page (Robert, 2 December 2026): the credit note is made in Zoho when the refund is created;
// the money goes back only when someone presses Approve refund in Stripe.
export default function AdminOrderRefunds({ orderId, initial }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const room = initial?.refundable;
  const [picks, setPicks] = useState(() => fullPicks(room));
  const [freight, setFreight] = useState(true);
  const [reason, setReason] = useState('');

  if (!initial) return null;
  const refunds = initial.refunds || [];
  const total = plannedCents(room, picks, freight);

  async function call(url, body) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || data.detail || 'That did not work');
      setMessage(data.message || 'Done.');
      router.refresh();
      return true;
    } catch (err) {
      setError(err.message);
      router.refresh(); // the refund may have moved on even so
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create() {
    if (busy) return;
    if (!reason.trim()) { setError('Say why it is being refunded: it goes on the credit note.'); return; }
    if (!window.confirm(`Create a refund of ${cents(total)}? This makes the credit note in Zoho. No money goes back until you press Approve refund in Stripe.`)) return;
    const lines = Object.entries(picks).map(([line_id, quantity]) => ({ line_id, quantity: Number(quantity) || 0 })).filter((l) => l.quantity > 0);
    if (await call(`/api/admin/orders/${orderId}/refunds`, { lines, freight, reason })) setOpen(false);
  }

  async function approve(refund, again) {
    if (busy) return;
    if (!window.confirm(again ? `Ask Stripe again for the ${cents(refund.amount_cents)} refund? If Stripe already made it, it is not made twice.` : `Refund ${cents(refund.amount_cents)} to the customer's card in Stripe now? This cannot be undone.`)) return;
    await call(`/api/admin/refunds/${refund.id}/approve`);
  }

  async function action(refund, name, ask) {
    if (busy) return;
    if (ask && !window.confirm(ask)) return;
    await call(`/api/admin/refunds/${refund.id}/${name}`);
  }

  return (
    <div className="admin-card" id="refunds">
      <h2 className="admin-heading">Refunds</h2>
      {room && (
        <p>
          Paid {cents(room.paid_cents)}. Refunded {cents(room.refunded_cents)}. Left to refund {cents(room.remaining_cents)}.
        </p>
      )}

      {refunds.map((r) => {
        const b = refundButtons(r);
        const u = unsettledButtons(r);
        return (
          <div key={r.id} className="admin-card" style={{ marginBottom: '1rem' }}>
            <p>
              <strong>{cents(r.amount_cents)}</strong>{' '}
              <span className={`admin-status is-${refundStatusTone(r.status)}`}>{refundStatusLabel(r.status)}</span>
              {r.created_at ? <span className="admin-muted"> {formatDateTime(r.created_at)}</span> : null}
            </p>
            <p>Reason: {r.reason}</p>
            <ul>
              {(r.lines || []).map((l) => <li key={l.line_id}>{l.quantity} &times; {l.sku} {l.name}: {cents(l.amount_cents)}</li>)}
              {r.freight_cents ? <li>Freight: {cents(r.freight_cents)}</li> : null}
            </ul>
            <p>{creditNoteLabel(r)}{r.creditnote_error && r.creditnote_status !== 'done' ? `: ${r.creditnote_error}` : ''}</p>
            {r.stripe_refund_id && <p>Stripe refund {r.stripe_refund_id} ({r.stripe_status})</p>}
            {r.stripe_error && ['stripe_failed', 'stripe_unknown'].includes(r.status) && <p className="form-error">Stripe: {r.stripe_error}</p>}
            {r.zoho_refund_status && <p>{zohoRefundLabel(r)}{r.zoho_refund_error && r.zoho_refund_status !== 'done' ? `: ${r.zoho_refund_error}` : ''}</p>}
            <div className="admin-actions">
              {b.approve && (
                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => approve(r)}>
                  Approve refund in Stripe
                </button>
              )}
              {u.check && (
                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => action(r, 'stripe-check')}>
                  Check in Stripe
                </button>
              )}
              {u.askAgain && (
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => approve(r, true)}>
                  Ask Stripe again
                </button>
              )}
              {b.creditNote && (
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => action(r, 'credit-note')}>
                  Try the credit note again
                </button>
              )}
              {b.zohoRefund && (
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => action(r, 'zoho-refund')}>
                  Record the refund in Zoho again
                </button>
              )}
              {b.cancel && (
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
                  onClick={() => action(r, 'cancel', 'Cancel this refund? Nothing has gone back to the customer; the credit note is voided in Zoho.')}>
                  Cancel refund
                </button>
              )}
            </div>
          </div>
        );
      })}

      {!initial.can_refund && <p className="admin-muted">This order has no Stripe payment to refund.</p>}

      {initial.can_refund && room && room.remaining_cents > 0 && !open && (
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => { setOpen(true); setPicks(fullPicks(room)); setFreight(true); }}>
          Refund
        </button>
      )}

      {open && room && (
        <div className="admin-card">
          <h3 className="admin-heading">New refund</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Item</th><th>Each (paid)</th><th>Refund how many</th></tr></thead>
              <tbody>
                {room.lines.map((l) => (
                  <tr key={l.line_id}>
                    <td>{l.sku} {l.name}</td>
                    <td>{cents(l.unit_cents)}</td>
                    <td>
                      <input type="number" min="0" max={l.quantity} value={picks[l.line_id] ?? 0} disabled={!l.quantity}
                        onChange={(e) => setPicks({ ...picks, [l.line_id]: Math.max(0, Math.min(l.quantity, Number(e.target.value) || 0)) })}
                        aria-label={`Refund how many ${l.sku}`} style={{ width: '5rem' }} />
                      <span className="admin-muted"> of {l.quantity}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {room.freight_cents > 0 && (
            <label className="form-check">
              <input type="checkbox" checked={freight} onChange={(e) => setFreight(e.target.checked)} /> Refund the freight ({cents(room.freight_cents)})
            </label>
          )}
          <label className="form-label" htmlFor="refund-reason">Why (goes on the Zoho credit note)</label>
          <textarea id="refund-reason" className="form-input" rows={2} maxLength={500} value={reason}
            onChange={(e) => setReason(e.target.value)} placeholder="For example: out of stock, customer chose a refund" />
          <p><strong>Refund total: {cents(total)}</strong></p>
          <div className="admin-actions">
            <button type="button" className="btn btn-primary" disabled={busy || total <= 0} onClick={create}>Create refund and credit note</button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setOpen(false)}>Close</button>
          </div>
          <p className="admin-muted">Creating it makes the credit note in Zoho only. The money goes back when you press Approve refund in Stripe.</p>
        </div>
      )}

      {message && <p className="form-success" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
