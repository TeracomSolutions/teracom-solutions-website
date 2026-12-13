'use client';

// "Return items" on one of the customer's orders (Robert, 13 December 2026). We email them at every step.
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function CustomerReturnForm({ order }) {
  const router = useRouter();
  const items = (order.items || []).filter((i) => i.line_id);
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(() => Object.fromEntries(items.map((i) => [i.line_id, 0])));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  if (!items.length) return null;
  if (sent) return <p className="form-success" role="status">{sent}</p>;
  if (!open) return <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>Return items</button>;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/customer/orders/${encodeURIComponent(order.id)}/returns`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, lines: Object.entries(qty).map(([line_id, quantity]) => ({ line_id, quantity })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Your request could not be sent.');
      setSent(data.message || 'Return requested.');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="customer-return-form" onSubmit={submit}>
      <p>How many of each would you like to return?</p>
      {items.map((i) => (
        <label key={i.line_id} className="form-label">{i.name}
          <input type="number" className="form-input" min={0} max={i.quantity} value={qty[i.line_id]}
            onChange={(e) => setQty({ ...qty, [i.line_id]: Math.max(0, Math.min(i.quantity, Math.floor(Number(e.target.value) || 0))) })} />
        </label>
      ))}
      <label className="form-label">Why are they coming back?
        <textarea className="form-input" rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} required />
      </label>
      <button type="submit" className="btn btn-primary" disabled={busy}>Send return request</button>{' '}
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </form>
  );
}
