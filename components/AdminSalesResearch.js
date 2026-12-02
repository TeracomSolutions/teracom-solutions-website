'use client';

import { useCallback, useEffect, useState } from 'react';

// Sales > Research (Robert, 29 and 30 November 2026): what sells overseas that Australia does not have yet, and which
// drop-ship supplier has it. Backend services/sales_research.py. Nothing is listed: Make draft adds an unpublished
// draft through the Marketplace import, for review on Store > Marketplace.

const AUSTRALIA = {
  not_in_australia: ['Not found in Australia', 'is-connected'],
  few_in_australia: ['Few Australian sellers', 'is-attention'],
  sold_in_australia: ['Already sold in Australia', 'is-failing'],
  not_checked: ['Australia not checked', 'is-not_set_up'],
};
const RUN_STATUS = { queued: 'is-running', running: 'is-running', done: 'is-connected', failed: 'is-failing' };

function money(cents) {
  return cents === null || cents === undefined ? '-' : '$' + (cents / 100).toFixed(2);
}

function when(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

function Ready({ ready }) {
  if (!ready) return null;
  const rows = [
    [ready.own_model, 'Our own AI model', 'On AI Connections, Tera\'s settings, tick Answer with Tera\'s own model on this server first (or add a self-hosted model there).'],
    [ready.ebay, 'eBay Australia check', 'Add the eBay App ID and Cert ID on System > Connections, Advertising, eBay. The Connect sign-in is not needed for this.'],
    [ready.amazon, 'Amazon Australia check', 'Set up the Amazon (Selling Partner API) card on System > Connections.'],
    [ready.suppliers, 'Supplier search (CJ Dropshipping, AliExpress)', 'Add the CJ Dropshipping or AliExpress keys on System > Connections.'],
  ];
  return (
    <ul className="research-ready">
      {rows.map(([ok, name, fix]) => (
        <li key={name}>
          <span className={'admin-status ' + (ok ? 'is-connected' : 'is-not_set_up')}>{ok ? 'Ready' : 'Not set up'}</span> {name}
          {ok ? null : <span className="admin-muted"> {fix}</span>}
        </li>
      ))}
    </ul>
  );
}

function Supplier({ match, onDraft, state }) {
  const days = match.shipping_days && match.shipping_days[0] ? ` (${match.shipping_days[0]}-${match.shipping_days[1]} days)` : '';
  return (
    <tr>
      <td>{match.provider_label}</td>
      <td>{match.url ? <a href={match.url} target="_blank" rel="noreferrer">{match.title}</a> : match.title}</td>
      <td>{money(match.cost_cents)}</td>
      <td>{match.shipping_cents === null ? <span className="admin-muted">not quoted</span> : money(match.shipping_cents) + days}</td>
      <td>{money(match.price_cents)} <span className="admin-muted">at {match.markup_percent}%</span></td>
      <td>
        {state?.done ? (
          <span className="admin-status is-connected">{state.done}</span>
        ) : (
          <button type="button" className="btn btn-secondary btn-sm" disabled={state?.busy || !match.cost_cents} onClick={() => onDraft(match)}>
            {state?.busy ? 'Adding...' : 'Make draft'}
          </button>
        )}
        {state?.error ? <p className="form-error">{state.error}</p> : null}
      </td>
    </tr>
  );
}

function Product({ product, sources, onDraft, drafts }) {
  const [label, tone] = AUSTRALIA[product.australia] || AUSTRALIA.not_checked;
  const cited = (product.sources || []).map((n) => sources.find((s) => s.n === n)).filter(Boolean);
  return (
    <article className="research-product">
      <h3>
        {product.name} <span className={'admin-status ' + tone}>{label}</span>
      </h3>
      {product.why ? <p>{product.why}</p> : null}
      {cited.length ? (
        <p className="admin-muted">
          Seen in:{' '}
          {cited.map((s, i) => (
            <span key={s.n}>
              {i ? ', ' : ''}
              <a href={s.url} target="_blank" rel="noreferrer">{s.title || s.url}</a>{s.place ? <span className="admin-muted"> ({s.place})</span> : null}
            </span>
          ))}
        </p>
      ) : null}
      <ul className="research-facts">
        <li>
          eBay Australia:{' '}
          {product.ebay ? `${product.ebay.australia} listings from Australian sellers, ${product.ebay.all} in all` : 'not checked'}
          {product.ebay?.examples?.[0] ? (
            <> (for example <a href={product.ebay.examples[0].url} target="_blank" rel="noreferrer">{product.ebay.examples[0].title}</a>{product.ebay.examples[0].price ? `, ${product.ebay.examples[0].currency} ${product.ebay.examples[0].price}` : ''})</>
          ) : null}
        </li>
        <li>
          Amazon Australia:{' '}
          {product.amazon ? `${product.amazon.count} matching products${product.amazon.best_rank ? `, best sales rank ${product.amazon.best_rank} in ${product.amazon.rank_in}` : ''}` : 'not checked'}
        </li>
        <li>Our store: {product.in_our_store ? `${product.in_our_store} products with these words` : 'none'}</li>
        <li className="admin-muted">Searched for: {product.search_words}</li>
      </ul>
      {product.suppliers === undefined ? (
        <p className="admin-muted">Checking...</p>
      ) : product.suppliers.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Supplier</th><th>Product</th><th>Cost</th><th>Shipping to Australia</th><th>Our price inc GST</th><th /></tr>
            </thead>
            <tbody>
              {product.suppliers.map((m) => (
                <Supplier key={m.provider + m.provider_product_id} match={m} onDraft={onDraft} state={drafts[m.provider + ':' + m.provider_product_id]} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="admin-muted">No supplier match found.</p>
      )}
    </article>
  );
}

// Topics to click (Robert, 2 December 2026: put some examples in there).
const EXAMPLES = ['home security cameras', 'phone accessories', 'car gadgets', 'smart home', 'pet products', 'camping gear',
  'kitchen gadgets', 'fitness gear', 'gaming accessories', 'baby products', 'outdoor lighting', 'tools'];

export default function AdminSalesResearch() {
  const [data, setData] = useState(null);
  const [openId, setOpenId] = useState('');
  const [topic, setTopic] = useState('');
  const [allowPaid, setAllowPaid] = useState(false);
  const [places, setPlaces] = useState(null); // null: every place
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState({});

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/sales/research');
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || out.detail || 'Could not load the research.');
      setData(out);
      setOpenId((current) => current || out.runs?.[0]?.id || '');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const running = (data?.runs || []).some((r) => r.busy);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [running, load]);

  async function start(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/sales/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, allow_paid: allowPaid, places: places || [] }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || out.detail || 'The research did not start.');
      setOpenId(out.id);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(run) {
    if (!window.confirm(`Delete the research on "${run.topic || 'anything'}" from ${when(run.created_at)}? It cannot be brought back. Drafts already made stay.`)) return;
    const res = await fetch('/api/admin/sales/research/' + run.id, { method: 'DELETE' });
    if (!res.ok) {
      const out = await res.json().catch(() => ({}));
      setError(out.error || out.detail || 'It was not deleted.');
      return;
    }
    setOpenId('');
    await load();
  }

  async function makeDraft(match) {
    const key = match.provider + ':' + match.provider_product_id;
    setDrafts((d) => ({ ...d, [key]: { busy: true } }));
    try {
      const res = await fetch('/api/admin/marketplace/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: match.provider,
          provider_product_id: match.provider_product_id,
          markup_percent: match.markup_percent,
          shipping_cents: match.shipping_cents || 0,
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || out.detail || 'The draft was not made.');
      setDrafts((d) => ({ ...d, [key]: { done: out.status === 'duplicate' ? 'Already a draft' : 'Draft made' } }));
    } catch (err) {
      setDrafts((d) => ({ ...d, [key]: { error: err.message } }));
    }
  }

  const runs = data?.runs || [];
  const open = runs.find((r) => r.id === openId);
  const options = data?.places || [];
  const ticked = (key) => places === null || places.includes(key);
  function toggle(key) {
    const now = places === null ? options.map((o) => o.key) : places;
    const next = now.includes(key) ? now.filter((k) => k !== key) : [...now, key];
    setPlaces(next.length === options.length ? null : next);
  }
  const placeNames = (run) => {
    const keys = run.places || [];
    if (!keys.length || keys.length === options.length) return 'Everywhere';
    return keys.map((k) => options.find((o) => o.key === k)?.label || k).join(', ');
  };

  return (
    <>
      <section className="admin-card">
        <h2>Start research</h2>
        <p className="lead">Finds products selling well overseas in the places you tick, checks whether they are already sold in Australia, and finds drop-ship suppliers for them. Type just the kind of product: it searches each place for its best sellers itself. It takes about 5 to 8 minutes on our own AI model, which costs nothing.</p>
        <Ready ready={data?.ready} />
        <form className="research-form" onSubmit={start}>
          <label>
            Topic <span className="admin-muted">(the kind of product, for example home security cameras; leave it blank for anything)</span>
            <input type="text" value={topic} maxLength={80} onChange={(e) => setTopic(e.target.value)} disabled={busy || running}
              placeholder="home security cameras" />
          </label>
          <div className="research-examples" aria-label="Example topics">
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" className="btn btn-secondary btn-sm" onClick={() => setTopic(ex)} disabled={busy || running}>{ex}</button>
            ))}
          </div>
          {options.length ? (
            <fieldset className="research-places" disabled={busy || running}>
              <legend>
                Where to look{' '}
                <button type="button" className="admin-link-button" onClick={() => setPlaces(null)}>Tick all</button>{' '}
                <button type="button" className="admin-link-button" onClick={() => setPlaces([])}>Clear</button>
              </legend>
              {options.map((o) => (
                <label key={o.key} className="admin-check">
                  <input type="checkbox" checked={ticked(o.key)} onChange={() => toggle(o.key)} /> {o.label}
                </label>
              ))}
              {places !== null && !places.length ? <p className="admin-muted">Nothing ticked: it looks everywhere.</p> : null}
            </fieldset>
          ) : null}
          <label className="admin-check">
            <input type="checkbox" checked={allowPaid} onChange={(e) => setAllowPaid(e.target.checked)} disabled={busy || running} />
            Use paid AI if our own model is not answering <span className="admin-muted">(costs a few cents a run)</span>
          </label>
          <button type="submit" className="btn btn-primary" disabled={busy || running}>
            {running ? 'Research running...' : busy ? 'Starting...' : 'Start research'}
          </button>
        </form>
        {error ? <p className="form-error">{error}</p> : null}
      </section>

      {runs.length ? (
        <section className="admin-card">
          <h2>Research runs</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Started</th><th>Topic</th><th>Status</th><th>Result</th><th /></tr></thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id} className={r.id === openId ? 'is-selected' : undefined}>
                    <td>{when(r.created_at)}</td>
                    <td>{r.topic || 'Anything'}<br /><span className="admin-muted">{placeNames(r)}</span></td>
                    <td><span className={'admin-status ' + (RUN_STATUS[r.status] || 'is-unknown')}>{r.busy ? r.step : r.status === 'done' ? 'Finished' : r.status === 'failed' ? 'Stopped' : 'Not finished'}</span></td>
                    <td>{r.detail}</td>
                    <td className="research-actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpenId(r.id)}>Open</button>
                      {r.busy ? null : <button type="button" className="btn btn-secondary btn-sm" onClick={() => remove(r)}>Delete</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {open ? (
        <section className="admin-card">
          <h2>{open.topic || 'Anything'} <span className="admin-muted">{when(open.created_at)}</span></h2>
          <p className="admin-muted">Looked in: {placeNames(open)}{open.typed && open.typed.toLowerCase() !== (open.topic || '').toLowerCase() ? ` (you typed "${open.typed}")` : ''}</p>
          <p className="admin-muted">
            {open.busy ? open.step + '. ' : ''}{open.model ? `Read by ${open.model}. ` : ''}{(open.sources || []).length} web results read.
          </p>
          {open.status === 'failed' ? <p className="form-error">{open.detail}</p> : null}
          {(open.notes || []).length ? (
            <ul className="research-notes">{open.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          ) : null}
          <p className="admin-muted">Before listing: products that plug into the mains may need Australian electrical safety registration (the RCM mark), and lithium batteries have shipping rules; check with the supplier. Drafts stay unpublished until approved on Store &gt; Marketplace.</p>
          {(open.products || []).map((p) => (
            <Product key={p.name} product={p} sources={open.sources || []} onDraft={makeDraft} drafts={drafts} />
          ))}
        </section>
      ) : null}
    </>
  );
}
