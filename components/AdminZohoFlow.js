'use client';

import { useEffect, useState } from 'react';

// Connections -> Zoho order flow (Robert, 2026-10-21): the switches for what the
// website may do in Zoho Books. Everything is off until it is turned on, and a
// function that is switched off is only shown as "would have sent". Live mode,
// the organisation ids and the live confirmation stay server settings.

async function send(changes) {
  const response = await fetch('/api/admin/connections/zoho-flow', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.detail || 'The setting was not saved.');
  return data;
}

function Switch({ label, checked, onChange, hint, disabled }) {
  return (
    <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', margin: '8px 0' }}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span>
        <strong>{label}</strong>
        {hint ? <span className="admin-muted"> {hint}</span> : null}
      </span>
    </label>
  );
}

export default function AdminZohoFlow({ initial }) {
  const [state, setState] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [taxes, setTaxes] = useState(null);
  const [accounts, setAccounts] = useState(null);
  const [freightSku, setFreightSku] = useState(initial?.po_freight_item?.sku || initial?.po_freight_item_default_sku || 'TS-FREIGHT');
  const [standardFreight, setStandardFreight] = useState(((initial?.po_freight_default_cents ?? 2500) / 100).toFixed(2));

  // GST codes from Zoho Books, for purchase order lines (Zoho refuses a purchase order line without one).
  useEffect(() => {
    let alive = true;
    fetch('/api/admin/connections/zoho-flow/taxes')
      .then((res) => res.json())
      .then((data) => { if (alive) setTaxes(data); })
      .catch(() => { if (alive) setTaxes({ taxes: [], error: 'Could not read the taxes from Zoho Books.' }); });
    fetch('/api/admin/connections/zoho-flow/accounts')
      .then((res) => res.json())
      .then((data) => { if (alive) setAccounts(data); })
      .catch(() => { if (alive) setAccounts({ accounts: [], error: 'Could not read the accounts from Zoho Books.' }); });
    return () => { alive = false; };
  }, []);

  if (!state) return null;

  async function change(changes, note) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      setState(await send(changes));
      setMessage(note);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-card" style={{ marginTop: '24px' }}>
      <h2 style={{ marginTop: 0 }}>Zoho order flow</h2>
      <p className="admin-muted" style={{ marginTop: 0 }}>
        What the website may do in Zoho Books when an order is paid. Everything is off until you turn it on. A function that is switched off is not created in Zoho; it is recorded as would have sent. Live mode is set on the server.
      </p>
      <p><strong>{state.banner?.text}</strong></p>
      {(state.warnings || []).map((text) => (
        <p key={text} className="form-note-banner" role="status">{text}</p>
      ))}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-note-banner" role="status">{message}</p>}

      <h3>The flow</h3>
      <Switch
        label="Order flow on"
        hint="Record paid orders and run the Zoho steps. Off: nothing happens."
        checked={state.flow_enabled}
        disabled={busy}
        onChange={(value) => change({ flow_enabled: value }, value ? 'The order flow is on.' : 'The order flow is off.')}
      />
      <Switch
        label="Send to Zoho"
        hint="Off: every step is only previewed and nothing reaches Zoho."
        checked={state.writes_enabled}
        disabled={busy}
        onChange={(value) => change({ writes_enabled: value }, value ? 'Writes to Zoho are on.' : 'Writes to Zoho are off.')}
      />
      <p style={{ margin: '10px 0' }}>
        <label>
          <span className="admin-muted">Mode </span>
          <select
            value={state.mode}
            disabled={busy}
            onChange={(event) => change({ mode: event.target.value }, 'The mode is ' + event.target.value + '.')}
            aria-label="Zoho order flow mode"
          >
            {state.mode_choices.map((mode) => (
              <option key={mode} value={mode}>{mode === 'preview' ? 'Preview (nothing is sent)' : 'Test (the Zoho test organisation only)'}</option>
            ))}
            {state.mode === 'live' && <option value="live" disabled>Live (set on the server)</option>}
          </select>
        </label>
      </p>

      {state.flow && (
        <>
          <h3>How the flow works</h3>
          <p><strong>{state.flow.next_order}</strong></p>
          <ol className="zoho-flow-diagram">
            {state.flow.stages.map((stage) => (
              <li key={stage.key} className={`zoho-flow-stage is-${stage.state.toLowerCase()}`}>
                <span className={`admin-status is-${stage.state === 'ON' ? 'good' : stage.state === 'PREVIEW' ? 'warn' : 'muted'}`}>{stage.state}</span>
                <span><strong>{stage.label}</strong> <span className="admin-muted">{stage.off_text || stage.text}</span></span>
              </li>
            ))}
          </ol>
        </>
      )}

      <h3>GST code for purchase orders</h3>
      <p className="admin-muted" style={{ marginTop: 0 }}>
        Zoho Books needs a tax code on every purchase order line. Choose the GST code your bookkeeping uses for purchases; our costs are sent excluding GST.
      </p>
      {taxes === null ? (
        <p className="admin-muted">Reading the GST codes from Zoho Books...</p>
      ) : taxes.error ? (
        <p className="form-error">{taxes.error}</p>
      ) : (
        <p style={{ margin: '10px 0' }}>
          <select
            value={state.po_tax?.id || ''}
            disabled={busy}
            onChange={(event) => {
              const chosen = (taxes.taxes || []).find((t) => t.id === event.target.value);
              if (chosen) change({ po_tax_id: chosen.id }, 'Purchase orders use ' + chosen.name + '.');
            }}
            aria-label="GST code for purchase orders"
          >
            <option value="" disabled>Choose a GST code</option>
            {(taxes.taxes || []).map((t) => (
              <option key={t.id} value={t.id}>{t.name}{t.percentage !== undefined && t.percentage !== null ? ` (${t.percentage}%)` : ''}</option>
            ))}
          </select>
          {!state.po_tax ? <span className="form-error"> Not chosen: purchase orders cannot be created in Zoho until it is.</span> : null}
        </p>
      )}

      <h3>Freight on purchase orders</h3>
      <p className="admin-muted" style={{ marginTop: 0 }}>
        Freight is added as the Zoho freight item, so it books to that item&apos;s account. Each supplier can have its own amount on its Ordering details; the standard is used for every supplier without one.
      </p>
      <p style={{ margin: '10px 0' }}>
        <label>Freight item SKU in Zoho{' '}
          <input type="text" value={freightSku} disabled={busy} onChange={(e) => setFreightSku(e.target.value)} style={{ width: 160 }} />
        </label>{' '}
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy || !freightSku.trim()}
          onClick={() => change({ po_freight_item_sku: freightSku.trim() }, 'Freight is added as the Zoho item ' + freightSku.trim() + '.')}>Use this item</button>
        {state.po_freight_item ? <span className="admin-muted"> Using {state.po_freight_item.name} ({state.po_freight_item.sku}).</span>
          : <span className="form-error"> Not chosen yet.</span>}
      </p>
      <p style={{ margin: '10px 0' }}>
        <label>Standard freight per purchase order ($, ex GST){' '}
          <input type="text" inputMode="decimal" value={standardFreight} disabled={busy} onChange={(e) => setStandardFreight(e.target.value)} style={{ width: 100 }} />
        </label>{' '}
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
          onClick={() => {
            const text = String(standardFreight).replace(/[$,\s]/g, '');
            if (!text.length) { setError('Please enter a standard freight amount.'); return; }
            const cents = Math.round(Number(text) * 100);
            if (!Number.isFinite(cents) || cents < 0 || cents > 100000) { setError('Standard freight must be from $0 to $1,000.'); return; }
            change({ po_freight_default_cents: cents }, 'Standard freight is now $' + (cents / 100).toFixed(2) + ' per purchase order.');
          }}>Save standard</button>
      </p>

      <h3>Freight account for purchase orders</h3>
      <p className="admin-muted" style={{ marginTop: 0 }}>
        The cost account the Freight line on purchase orders is booked to. The freight item chosen above must exist in Zoho and will book to its own account; this setting covers suppliers that still use a per-supplier freight amount on their Ordering details.
      </p>
      {accounts === null ? (
        <p className="admin-muted">Reading the accounts from Zoho Books...</p>
      ) : accounts.error ? (
        <p className="form-error">{accounts.error}</p>
      ) : (
        <p style={{ margin: '10px 0' }}>
          <select
            value={state.po_freight_account?.id || ''}
            disabled={busy}
            onChange={(event) => {
              const chosen = (accounts.accounts || []).find((a) => a.id === event.target.value);
              if (chosen) change({ po_freight_account_id: chosen.id }, 'Freight on purchase orders is booked to ' + chosen.name + '.');
            }}
            aria-label="Freight account for purchase orders"
          >
            <option value="" disabled>Choose an account</option>
            {(accounts.accounts || []).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          {!state.po_freight_account ? <span className="admin-muted"> Not chosen: needed before a supplier with freight can have a purchase order created.</span> : null}
        </p>
      )}

      <h3>What it may create in Zoho</h3>
      {state.functions.map((fn) => (
        <Switch
          key={fn.key}
          label={fn.label}
          hint={fn.description + (fn.off_text ? ' ' + fn.off_text : '')}
          checked={fn.enabled}
          disabled={busy}
          onChange={(value) => change({ functions: { [fn.key]: value } }, fn.label + (value ? ': on.' : ': off.'))}
        />
      ))}
    </section>
  );
}
