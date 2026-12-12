'use client';

import Link from 'next/link';
import { useState } from 'react';

import AccountingSetupHelp from '@/components/AccountingSetupHelp';
import ConnectionSetupHelp, { hasSetupHelp } from '@/components/ConnectionSetupHelp';
import AdminConnectionForm from '@/components/AdminConnectionForm';
import AdminAddDevice, { DeviceActions } from '@/components/AdminMonitoredDevices';
import AdminVoiceSample from '@/components/AdminVoiceSample';
import { checkedText, groupConnections, statusLabel, summarise, withResult } from '@/lib/connectionStatus';
import { ACCOUNTING_KEYS, CONNECT_NAMES, visibleConnections } from '@/lib/accountingPlatforms';

// Admin -> Connections: one card per outside service, server or computer,
// grouped, with Test, Edit and Manage. The list comes from the backend and
// the website (app/admin/connections/page.js).
async function call(url, method = 'POST') {
  const res = await fetch(url, { method });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.detail || 'That did not work. Try again.');
  return data;
}

function zohoReady(item) {
  const id = item.fields.find((field) => field.name === 'client_id');
  const secret = item.fields.find((field) => field.name === 'client_secret');
  return Boolean(id?.value && secret?.set);
}

// A card that also has its own page (Backups, Marketplace, Advertising...) links to it by name, so it is not a second
// "Edit" next to the card's own Edit (Robert, 29 November 2026).
const PAGE_NAMES = { '/admin/backups': 'Backups', '/admin/marketplace': 'Marketplace', '/admin/advertising': 'Advertising',
  '/admin/freight': 'Freight', '/admin/suppliers': 'Suppliers' };
function pageButton(href) {
  const name = PAGE_NAMES[href.split('?')[0]];
  return name ? `Open ${name}` : 'Open its page';
}

export default function AdminConnections({ initial, notice, platform = '' }) {
  const [list, setList] = useState(initial || []);
  const [busy, setBusy] = useState('');
  const [editing, setEditing] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState(notice || null);

  async function reload() {
    try {
      setList(await call('/api/admin/connections', 'GET'));
    } catch (err) {
      setError(err.message);
    }
  }

  async function runTest(key) {
    const result = await call(`/api/admin/connections/${encodeURIComponent(key)}/check`);
    setList((current) => withResult(current, result));
  }

  async function test(key) {
    setBusy(key);
    setError('');
    try {
      await runTest(key);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function testAll() {
    setBusy('all');
    setError('');
    for (const item of list.filter((entry) => entry.can_test && entry.status !== 'not_set_up')) {
      try {
        await runTest(item.key);
      } catch (err) {
        setError(err.message);
      }
    }
    setBusy('');
  }

  async function connectAccounting(key) {
    setBusy(key + '-connect');
    setError('');
    try {
      const data = await call(`/api/admin/connections/${encodeURIComponent(key)}/authorize`);
      window.location.assign(data.url);
    } catch (err) {
      setError(err.message);
      setBusy('');
    }
  }

  async function connectZoho() {
    setBusy('zoho');
    setError('');
    try {
      const data = await call('/api/admin/connections/zoho/authorize');
      window.location.assign(data.url);
    } catch (err) {
      setError(err.message);
      setBusy('');
    }
  }

  function saved(text, ok = true) {
    setEditing('');
    setMessage({ ok, text });
    reload();
  }

  return (
    <div>
      {message ? (
        <p className={message.ok ? 'form-note-banner' : 'form-error'} role="status">{message.text}</p>
      ) : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="connection-summary">
        {summarise(list).map((part) => (
          <span key={part.status} className={`admin-status is-${part.status}`}>{part.count} {part.label}</span>
        ))}
        <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={testAll}>
          {busy === 'all' ? 'Checking…' : 'Check everything'}
        </button>
      </div>

      {groupConnections(visibleConnections(list, platform)).map(({ group, items }) => (
        <details key={group} className="connection-group">
          <summary>
            <h2>{group}</h2>
            {summarise(items).map((part) => (
              <span key={part.status} className={`admin-status is-${part.status}`}>{part.count} {part.label}</span>
            ))}
          </summary>
          <div className="connection-grid">
            {items.map((item) => (
              <article key={item.key} className="connection-card">
                <header>
                  <h3>{item.name}{ACCOUNTING_KEYS.includes(item.key) ? <> <AccountingSetupHelp connectionKey={item.key} redirectUri={item.redirect_uri} /></> : null}{hasSetupHelp(item.key) ? <> <ConnectionSetupHelp connectionKey={item.key} name={item.name} /></> : null}</h3>
                  <span className={`admin-status is-${item.status}`}>{statusLabel(item.status)}</span>
                </header>
                <p className="admin-muted">{item.purpose}</p>
                <p className="connection-detail">{item.detail}</p>
                {item.checked_at ? <p className="connection-checked">{checkedText(item.checked_at)}</p> : null}
                {item.held_by ? <p className="connection-checked">Keys are kept in {item.held_by}.</p> : null}
                <div className="admin-actions">
                  {item.can_test ? (
                    <button type="button" className="btn btn-secondary btn-sm" disabled={Boolean(busy)} onClick={() => test(item.key)}>
                      {busy === item.key ? 'Testing…' : 'Test'}
                    </button>
                  ) : null}
                  {item.editable ? (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(editing === item.key ? '' : item.key)}>
                      {editing === item.key ? 'Close' : 'Edit'}
                    </button>
                  ) : null}
                  {item.key === 'zoho_books' && zohoReady(item) ? (
                    <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={connectZoho}>
                      {busy === 'zoho' ? 'Opening Zoho…' : item.connected ? 'Connect again' : 'Connect to Zoho Books'}
                    </button>
                  ) : null}
                  {item.oauth && zohoReady(item) ? (
                    <button type="button" className="btn btn-primary btn-sm" disabled={Boolean(busy)} onClick={() => connectAccounting(item.key)}>
                      {busy === item.key + '-connect' ? 'Opening…' : item.connected ? 'Connect again' : `Connect to ${CONNECT_NAMES[item.key] || item.name}`}
                    </button>
                  ) : null}
                  {item.manage_href && item.manage_href.startsWith('https://') ? (
                    <a className="btn btn-secondary btn-sm" href={item.manage_href} target="_blank" rel="noopener noreferrer">Open its settings</a>
                  ) : null}
                  {item.manage_href && item.manage_href.startsWith('/') ? (
                    <Link className="btn btn-secondary btn-sm" href={item.manage_href}>{pageButton(item.manage_href)}</Link>
                  ) : null}
                  {item.device_id ? <DeviceActions item={item} onChanged={reload} /> : null}
                </div>
                {item.redirect_uri && item.key === 'ad_ebay' ? (
                  <p className="connection-checked">In eBay&apos;s User Tokens, set your RuName&apos;s auth accepted URL to: <code>{item.redirect_uri}</code></p>
                ) : item.redirect_uri && (ACCOUNTING_KEYS.includes(item.key) || item.oauth) ? (
                  <p className="connection-checked">Redirect URI to enter on the developer site: <code>{item.redirect_uri}</code></p>
                ) : null}
                {item.key === 'voice' && item.voice ? <AdminVoiceSample voice={item.voice} /> : null}
                {editing === item.key ? (
                  <AdminConnectionForm connection={item} onSaved={saved} onCancel={() => setEditing('')} />
                ) : null}
              </article>
            ))}
          </div>
          {group === 'Servers and computers' ? <AdminAddDevice onAdded={reload} /> : null}
        </details>
      ))}
    </div>
  );
}
