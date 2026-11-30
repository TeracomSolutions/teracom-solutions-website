'use client';

import { useCallback, useEffect, useState } from 'react';

// In Zoho now (Robert, 30 November 2026): the purchase order exactly as Zoho holds it, read live, so the lines,
// freight, GST, total, delivery address and attachments can be checked here before Send to supplier.

function money(value, currency) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '-';
  return (currency && currency !== 'AUD' ? currency + ' ' : '$') + n.toFixed(2);
}

export default function PurchaseOrderInZoho({ poId }) {
  const [view, setView] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/purchase-orders/${poId}/zoho`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.detail || 'Could not read it from Zoho.');
      setView(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }, [poId]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="po-zoho">
      <h4 className="admin-heading">
        In Zoho now{view?.number ? <> <span className="admin-muted">{view.number}</span></> : null}
        {view ? <span className={`admin-status ${view.emailed ? 'is-connected' : 'is-attention'}`} style={{ marginLeft: '0.5rem' }}>{view.emailed ? 'Emailed' : (view.status || '').replace(/_/g, ' ')}</span> : null}
        <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: '0.75rem' }} onClick={load} disabled={busy}>
          {busy ? 'Reading...' : 'Refresh'}
        </button>
      </h4>
      {error ? <p className="form-error">{error}</p> : null}
      {view ? (
        <>
          <p className="admin-muted">
            To {view.vendor}{view.date ? ` \u00b7 dated ${view.date}` : ''}{view.delivery_date ? ` \u00b7 delivery by ${view.delivery_date}` : ''}{view.reference ? ` \u00b7 reference ${view.reference}` : ''}
          </p>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>SKU</th><th>Product</th><th>Qty</th><th>Price</th><th>Amount</th><th>GST</th></tr>
              </thead>
              <tbody>
                {view.lines.map((line, i) => (
                  <tr key={i}>
                    <td>{line.sku || '-'}</td>
                    <td>{line.name}</td>
                    <td>{line.quantity}</td>
                    <td>{money(line.rate, view.currency)}</td>
                    <td>{money(line.amount, view.currency)}</td>
                    <td>{line.tax || 'none'}</td>
                  </tr>
                ))}
                <tr><td colSpan={4} style={{ textAlign: 'right' }}>Subtotal (ex GST)</td><td>{money(view.sub_total, view.currency)}</td><td /></tr>
                {view.taxes.map((t) => (
                  <tr key={t.name}><td colSpan={4} style={{ textAlign: 'right' }}>{t.name}</td><td>{money(t.amount, view.currency)}</td><td /></tr>
                ))}
                <tr><td colSpan={4} style={{ textAlign: 'right' }}><strong>Total</strong></td><td><strong>{money(view.total, view.currency)}</strong></td><td /></tr>
              </tbody>
            </table>
          </div>
          <div className="po-zoho-facts">
            <div>
              <strong>Deliver to</strong>
              <p>{view.deliver_to.length ? view.deliver_to.map((line, i) => <span key={i}>{line}<br /></span>) : '-'}</p>
            </div>
            <div>
              <strong>Attachments</strong>
              <p>
                {view.attachments.length ? view.attachments.map((a) => (
                  <span key={a.name}>{a.name} <span className="admin-muted">({a.emailed_with_it ? 'goes with the email' : 'not emailed'})</span><br /></span>
                )) : <span className="form-error">None: our delivery note is not attached.</span>}
              </p>
            </div>
          </div>
          {view.notes ? (
            <>
              <strong>Notes for the supplier</strong>
              <pre className="po-zoho-notes">{view.notes}</pre>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
