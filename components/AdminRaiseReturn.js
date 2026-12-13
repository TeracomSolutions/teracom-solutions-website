'use client';

// Staff raise a return for an order (Sales > Returns, from the order page's Start a return link).
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AdminRaiseReturn({ orderId, lines = [] }) {
  const router = useRouter();
  const [qty, setQty] = useState(() => Object.fromEntries(lines.map((l) => [l.line_id, 0])));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!lines.some((l) => l.quantity > 0)) return <p className="admin-muted">Nothing on this order can be returned (all refunded or already in a return).</p>;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/returns`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, lines: Object.entries(qty).map(([line_id, quantity]) => ({ line_id, quantity })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'That did not work.');
      router.push('/admin/sales/returns');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-card" onSubmit={submit}>
      <h2>Start a return</h2>
      {lines.map((l) => (
        <label key={l.line_id} className="form-label">{l.name} <span className="admin-muted">{l.sku}, up to {l.quantity}</span>
          <input type="number" className="form-input" min={0} max={l.quantity} value={qty[l.line_id]}
            onChange={(e) => setQty({ ...qty, [l.line_id]: Math.max(0, Math.min(l.quantity, Math.floor(Number(e.target.value) || 0))) })} />
        </label>
      ))}
      <label className="form-label">Why is it coming back?
        <textarea className="form-input" rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <button type="submit" className="btn btn-primary" disabled={busy}>Raise the return</button>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </form>
  );
}
