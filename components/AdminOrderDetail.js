'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { stepLabel, statusLabel, statusTone, nextStep, stepButtons, stepOutcome, describeCall, callSummary, cents, orderStatusLabel, orderStatusTone } from '@/lib/orderView';
import { formatDateTime } from '@/lib/adminFormat';
import OrderStageStrip from '@/components/OrderStageStrip';

// The address comes from Stripe as an object (line1, line2, city, state, postcode, country).
function addressText(address) {
  if (!address) return '-';
  if (typeof address === 'string') return address;
  const parts = [address.line1, String(address.line2 || '').toLowerCase() !== String(address.line1 || '').toLowerCase() ? address.line2 : null, address.city, address.state, address.postcode, address.country];
  return parts.filter(Boolean).join(', ') || '-';
}

export default function AdminOrderDetail({ detail }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!detail || !detail.order) {
    return <div className="admin-card">No order details available.</div>;
  }

  const { order, lines, steps, ledger, gap_cents } = detail;

  async function handleStepAction(stepName, action) {
    if (busy) return;

    setBusy(true);
    setMessage('');
    setError('');

    try {
      let response;
      if (action === 'prepare') {
        response = await fetch(`/api/admin/orders/${order.id}/steps/${stepName}/prepare`, {
          method: 'POST',
        });
      } else if (action === 'approve') {
        if (!window.confirm('Send this step to Zoho now? It cannot be undone from here.')) return;
        response = await fetch(`/api/admin/orders/${order.id}/steps/${stepName}/approve`, {
          method: 'POST',
        });
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'That did not work');

      const outcome = stepOutcome(stepName, action, data);
      setMessage(outcome.message || '');
      setError(outcome.error || '');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function releaseHold() {
    const note = window.prompt('What did you check? (for example: called the customer on the number from their website, card holder confirmed)');
    if (note === null) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch(`/api/admin/orders/${order.id}/release-hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'The hold could not be released.');
      setMessage('Hold released. The order steps can go ahead.');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function renderHold() {
    const hold = detail.hold;
    if (!hold) return null;
    if (!hold.held) {
      return (
        <div className="admin-card">
          <p className="admin-muted">
            Card fraud hold released{hold.released_by ? ` by ${hold.released_by}` : ''}{hold.at ? ` on ${formatDateTime(hold.at)}` : ''}
            {hold.note ? `: ${hold.note}` : '.'}
          </p>
        </div>
      );
    }
    return (
      <div className="admin-card order-hold" id="order-hold" role="alert">
        <h3 className="admin-heading">On hold: do not ship or order anything yet</h3>
        <p>The card fraud check held this order{hold.at ? ` on ${formatDateTime(hold.at)}` : ''} because:</p>
        <ul>{hold.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="admin-muted">
          Call the customer on a number you find yourself, not one from the order, and look at the payment in Stripe. If in doubt,
          refund it in Stripe. Every order step stays blocked until the hold is released.
        </p>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={releaseHold}>I have checked it: release the hold</button>
      </div>
    );
  }

  function renderOrderCard() {
    const { name, email, phone, job_reference, abn, shipping_address, status, mode, total_cents } = order;

    return (
      <div className="admin-card">
        <h3 className="admin-heading">Order Details</h3>
        <p className="lead">Customer: {name} &lt;{email}&gt;</p>
        <p>Phone: {phone || '-'}</p>
        {job_reference && <p>Job reference: {job_reference}</p>}
        {abn && <p>ABN: {abn}</p>}
        <p>Shipping address: {addressText(shipping_address)}</p>
        <p>Status: <span className={`admin-status is-${orderStatusTone(status)}`}>{orderStatusLabel(status)}</span></p>
        <p>Mode: {mode}</p>
        <p>Total: {cents(total_cents)}</p>
        {gap_cents !== 0 && (
          <p className="form-error">The lines and freight do not add up to what Stripe charged (gap {cents(gap_cents)}).</p>
        )}
      </div>
    );
  }

  function renderLinesTable() {
    if (!lines || lines.length === 0) return null;

    return (
      <div className="admin-card">
        <h3 className="admin-heading">Order Lines</h3>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Cost</th>
                <th>Supplier</th>
                <th>Product Match</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={index}>
                  <td>{line.sku}</td>
                  <td>{line.name}</td>
                  <td>{line.quantity}</td>
                  <td>{cents(line.unit_price_cents)}</td>
                  <td>{cents(line.cost_cents)}</td>
                  <td>{line.supplier_name}</td>
                  <td>{line.unmapped ? 'No matching product' : 'Matched'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function renderSteps() {
    if (!steps || steps.length === 0) return null;

    // Sort steps by seq
    const sortedSteps = [...steps].sort((a, b) => a.seq - b.seq);
    const held = Boolean(detail.hold?.held);

    return (
      <div className="admin-card">
        <h3 className="admin-heading">Order Steps</h3>
        {held && (
          <p className="admin-muted">
            On hold: the steps wait until the hold is released. <a href="#order-hold">Check it, then release the hold</a>.
          </p>
        )}
        {sortedSteps.map((step) => {
          const buttons = stepButtons(step, steps, { held });
          const tone = statusTone(step.status);

          return (
            <div key={step.name} className="admin-card" style={{ marginBottom: '1rem' }}>
              <h4 className="admin-heading">
                {stepLabel(step.name)}
                <span className={`admin-status is-${tone}`} style={{ marginLeft: '0.5rem' }}>
                  {statusLabel(step.status)}
                </span>
              </h4>
              <p>Attempts: {step.attempts}</p>

              {step.error && (
                <p className="form-error">Error: {step.error}</p>
              )}

              {step.payload?.calls && step.payload.calls.length > 0 && (
                <details style={{ marginBottom: '1rem' }}>
                  <summary>{step.status === 'done' ? 'What was sent' : 'What will be sent'}</summary>
                  {step.payload.calls.map((call, i) => {
                    const summary = callSummary(call);
                    return (
                      <div key={i} style={{ margin: '0.5rem 0 1rem' }}>
                        <p><strong>{summary.title}</strong></p>
                        {summary.rows.length > 0 && (
                          <table className="admin-table">
                            <tbody>
                              {summary.rows.map(([label, value], j) => (
                                <tr key={j}><th scope="row" style={{ width: '14rem' }}>{label}</th><td>{value}</td></tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    );
                  })}
                  <details>
                    <summary className="admin-muted">Technical detail (exactly what goes to Zoho)</summary>
                    <pre>{JSON.stringify(step.payload.calls, null, 2)}</pre>
                  </details>
                </details>
              )}

              <div className="admin-actions">
                {buttons.prepare && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleStepAction(step.name, 'prepare')}
                    disabled={busy}
                  >
                    Prepare
                  </button>
                )}

                {buttons.approve && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleStepAction(step.name, 'approve')}
                    disabled={busy}
                  >
                    Approve and send to Zoho
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  function renderLedgerTable() {
    if (!ledger || ledger.length === 0) return null;

    return (
      <div className="admin-card">
        <h3 className="admin-heading">Ledger</h3>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Kind</th>
                <th>Method and Path</th>
                <th>Status</th>
                <th>Zoho Record ID</th>
                <th>Refusal Reason or Error</th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((entry, index) => (
                <tr key={index}>
                  <td>{formatDateTime(entry.created_at)}</td>
                  <td>{entry.kind}</td>
                  <td>{entry.method} {entry.path}</td>
                  <td>{entry.status}</td>
                  <td>{entry.zoho_record_id || '-'}</td>
                  <td>{entry.refused_reason || entry.error || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <>
      <OrderStageStrip orderId={order.id} stages={detail.stages} current={detail.current_stage} stuck={detail.stuck}
        held={Boolean(detail.hold?.held)} />
      {renderHold()}
      {renderOrderCard()}
      {renderLinesTable()}
      {renderSteps()}
      {renderLedgerTable()}

      {message && (
        <div className="admin-card">
          <p className="admin-muted">{message}</p>
        </div>
      )}

      {error && (
        <div className="admin-card">
          <p className="form-error" role="alert">{error}</p>
        </div>
      )}
    </>
  );
}
