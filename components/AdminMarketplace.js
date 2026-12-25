"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import MarketplaceSettings from './MarketplaceSettings.js';
import MarketplaceSuppliers from './MarketplaceSuppliers.js';
import MarketplaceSearch from './MarketplaceSearch.js';
import MarketplaceImport from './MarketplaceImport.js';
import MarketplaceDrafts from './MarketplaceDrafts.js';
import MarketplaceOrders from './MarketplaceOrders.js';
import { marketplaceRequest } from '../lib/marketplaceClient.js';
import { findConnection, searchableSuppliers } from '../lib/marketplaceView.js';

export default function AdminMarketplace({ initial }) {
  const router = useRouter();
  const initialStatus = initial && initial.status ? initial.status : null;
  const initialSuppliers = (initial && initial.suppliers) || [];
  const initialConnections = (initial && initial.connections) || [];

  const firstSearchable = searchableSuppliers(initialSuppliers);
  const defaultSelected = firstSearchable.length
    ? firstSearchable[0].name
    : (initialSuppliers.length ? initialSuppliers[0].name : '');

  const [status, setStatus] = useState(initialStatus);
  const [suppliers, setSuppliers] = useState(initialSuppliers);
  const [connections, setConnections] = useState(initialConnections);
  const [selected, setSelected] = useState(defaultSelected);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');

  function reload() {
    setError('');
    Promise.all([
      marketplaceRequest('status'),
      marketplaceRequest('suppliers'),
      // Without access to Connections there is nothing to fetch; the key form says so.
      initial && initial.connectionsRefused ? [] : fetch('/api/admin/connections').then((r) => r.json()).catch(() => null),
    ]).then(([statusAnswer, suppliersAnswer, connectionsData]) => {
      const failed = !statusAnswer.ok || !suppliersAnswer.ok || !Array.isArray(connectionsData);
      if (statusAnswer.ok && statusAnswer.data) {
        setStatus(statusAnswer.data);
      }
      if (suppliersAnswer.ok && suppliersAnswer.data) {
        setSuppliers(suppliersAnswer.data.suppliers || []);
      }
      if (Array.isArray(connectionsData)) {
        setConnections(connectionsData.filter((c) => c.key === 'marketplace' || (c.key && c.key.startsWith('mp_'))));
      }
      if (failed) {
        setError('Some of this page could not be refreshed.');
      }
      router.refresh();
    }).catch(() => {
      setError('Some of this page could not be refreshed.');
      router.refresh();
    });
  }

  const defaultMarkup = status && status.settings ? status.settings.default_markup : 40;
  const selectedSupplier = suppliers.find((item) => item.name === selected) || null;

  return (
    <div className="order-dash">
      {initial && initial.notice ? (
        <p className={initial.notice.tone === 'bad' ? 'form-error' : 'admin-muted'} role="status">{initial.notice.text}</p>
      ) : null}
      {(error || !status) ? (
        <p className="form-error" role="alert">{!status ? 'The marketplace settings could not be loaded, so only the suppliers and drafts are shown. Reload the page to try again.' : error}</p>
      ) : null}
      {status ? <MarketplaceSettings status={status} connection={findConnection(connections, 'marketplace')} onChanged={reload} /> : null}
      <MarketplaceSuppliers suppliers={suppliers} connections={connections} connectionsRefused={Boolean(initial && initial.connectionsRefused)} selected={selected} onSelect={setSelected} onChanged={reload} />
      {status ? <MarketplaceSearch status={status} suppliers={suppliers} selected={selected} defaultMarkup={defaultMarkup} onImported={() => setRefreshKey(refreshKey + 1)} /> : null}
      {status ? <MarketplaceImport supplier={selectedSupplier} status={status} onImported={() => setRefreshKey(refreshKey + 1)} /> : null}
      <MarketplaceDrafts refreshKey={refreshKey} />
      {status ? <MarketplaceOrders status={status} /> : null}
    </div>
  );
}
