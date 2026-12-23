'use client';

import { useState, useEffect } from 'react';
import AdminBars from '@/components/AdminBars';
import AdminSalesSnapshot from '@/components/AdminSalesSnapshot';
import { PRESETS, COMPARISONS, dollars, kpiCards, seriesForBars, toCsv, summaryQuery } from '@/lib/salesView';
import { formatDateTime } from '@/lib/adminFormat';

export default function AdminSalesDashboard() {
  const [range, setRange] = useState('30d');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  // The period on screen. null while "Choose dates" is waiting for both dates and Show.
  const [period, setPeriod] = useState({ range: '30d' });
  const [compare, setCompare] = useState('previous');
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState({ total: 0, orders: [] });
  const [ordersError, setOrdersError] = useState('');
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [q, setQ] = useState(''); // what is typed in the search box
  const [search, setSearch] = useState(''); // what was searched for: changes when Search is pressed
  const [page, setPage] = useState(1);

  // The figures: loaded again when the period or the comparison changes. `stale` drops an answer that comes back
  // after something newer was asked for.
  useEffect(() => {
    if (!period) return undefined;
    let stale = false;
    async function loadSummary() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch('/api/admin/sales/summary' + summaryQuery({ ...period, compare }));
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'The sales numbers could not be loaded.');
        if (!stale) setSummary(data);
      } catch (err) {
        if (!stale) setError(err.message);
      } finally {
        if (!stale) setLoading(false);
      }
    }
    loadSummary();
    return () => { stale = true; };
  }, [period, compare]);

  // The orders list: loaded on its own, so searching and turning pages leave the rest of the page as it is.
  useEffect(() => {
    if (!period) return undefined;
    let stale = false;
    async function loadOrders() {
      setOrdersLoading(true);
      setOrdersError('');
      try {
        const { range: name, start: from = '', end: to = '' } = period;
        const limit = 50;
        const skip = (page - 1) * limit;
        const response = await fetch(`/api/admin/sales/orders?range=${name}&start=${from}&end=${to}&q=${encodeURIComponent(search)}&skip=${skip}&limit=${limit}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'The sales orders could not be loaded.');
        if (!stale) setOrders(data);
      } catch (err) {
        if (!stale) {
          setOrders({ total: 0, orders: [] });
          setOrdersError(err.message);
        }
      } finally {
        if (!stale) setOrdersLoading(false);
      }
    }
    loadOrders();
    return () => { stale = true; };
  }, [period, page, search]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    if (name === 'range') {
      setRange(value);
      setPage(1);
      setPeriod(value === 'custom' ? null : { range: value });
      setOrders({ total: 0, orders: [] });
      if (value !== 'custom') {
        setStart('');
        setEnd('');
      }
    } else {
      const setter = name === 'start' ? setStart : setEnd;
      setter(value);
    }
  };

  const handleCompareChange = (e) => {
    setCompare(e.target.value);
  };

  const handleShowClick = () => {
    setPage(1);
    setPeriod({ range, start, end });
    setOrders({ total: 0, orders: [] });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1); // Reset to first page on search
    setSearch(q);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // A snapshot panel was clicked: open its detail section and bring it into view.
  const openDetail = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.open = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Download CSV function
  const downloadCsv = (csvData, filename) => {
    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Generate CSV for top products
  const generateTopProductsCsv = () => {
    if (!summary || !summary.top || !summary.top.product) return '';

    const headers = ['Name', 'Items sold', 'Sales ex GST', 'Margin ex GST'];
    const rows = summary.top.product.map(item => [
      item.label,
      item.units,
      dollars(item.revenue_ex_cents),
      dollars(item.margin_cents)
    ]);

    return toCsv(headers, rows);
  };

  // Generate CSV for top brands
  const generateTopBrandsCsv = () => {
    if (!summary || !summary.top || !summary.top.brand) return '';

    const headers = ['Name', 'Items sold', 'Sales ex GST', 'Margin ex GST'];
    const rows = summary.top.brand.map(item => [
      item.label,
      item.units,
      dollars(item.revenue_ex_cents),
      dollars(item.margin_cents)
    ]);

    return toCsv(headers, rows);
  };

  // Generate CSV for top categories
  const generateTopCategoriesCsv = () => {
    if (!summary || !summary.top || !summary.top.category) return '';

    const headers = ['Name', 'Items sold', 'Sales ex GST', 'Margin ex GST'];
    const rows = summary.top.category.map(item => [
      item.label,
      item.units,
      dollars(item.revenue_ex_cents),
      dollars(item.margin_cents)
    ]);

    return toCsv(headers, rows);
  };

  // Generate CSV for top suppliers
  const generateTopSuppliersCsv = () => {
    if (!summary || !summary.top || !summary.top.supplier) return '';

    const headers = ['Name', 'Items sold', 'Sales ex GST', 'Margin ex GST'];
    const rows = summary.top.supplier.map(item => [
      item.label,
      item.units,
      dollars(item.revenue_ex_cents),
      dollars(item.margin_cents)
    ]);

    return toCsv(headers, rows);
  };

  // Generate CSV for breakdowns
  const generateBreakdownCsv = (breakdownKey) => {
    if (!summary || !summary.breakdowns || !summary.breakdowns[breakdownKey]) return '';

    let headers;
    let rows;

    switch (breakdownKey) {
      case 'state':
        headers = ['Name', 'Orders', 'Sales inc GST'];
        rows = summary.breakdowns[breakdownKey].map(item => [
          item.label,
          item.orders,
          dollars(item.revenue_inc_cents)
        ]);
        break;
      case 'coupon':
        headers = ['Name', 'Orders', 'Sales inc GST'];
        rows = summary.breakdowns[breakdownKey].map(item => [
          item.label,
          item.orders,
          dollars(item.revenue_inc_cents)
        ]);
        break;
      case 'freight':
        headers = ['Name', 'Orders', 'Sales inc GST'];
        rows = summary.breakdowns[breakdownKey].map(item => [
          item.label,
          item.orders,
          dollars(item.revenue_inc_cents)
        ]);
        break;
      case 'customer_type':
        headers = ['Name', 'Orders', 'Sales inc GST'];
        rows = summary.breakdowns[breakdownKey].map(item => [
          item.label,
          item.orders,
          dollars(item.revenue_inc_cents)
        ]);
        break;
      case 'industry':
        headers = ['Industry', 'Orders', 'Sales inc GST'];
        rows = summary.breakdowns[breakdownKey].map(item => [
          item.label,
          item.orders,
          dollars(item.revenue_inc_cents)
        ]);
        break;
      default:
        return '';
    }

    return toCsv(headers, rows);
  };

  // Generate CSV for orders table
  const generateOrdersCsv = () => {
    if (!orders || !orders.orders) return '';

    const headers = ['Date', 'Buyer', 'State', 'Items', 'Total', 'Discount', 'Coupon'];
    const rows = orders.orders.map(order => [
      formatDateTime(order.created_at),
      order.name,
      order.state,
      order.units,
      dollars(order.total_cents),
      dollars(order.discount_cents),
      order.coupon || ''
    ]);

    return toCsv(headers, rows);
  };

  // Period, comparison and export: one bar above the snapshot. It always stays, so the period can be changed after an error.
  const filterBar = (
    <div className="snap-bar">
      <div className="snap-filters">
        <select name="range" value={range} onChange={handleFilterChange} className="admin-select" aria-label="Period">
          {PRESETS.map(preset => (
            <option key={preset.key} value={preset.key}>{preset.label}</option>
          ))}
        </select>
        {range === 'custom' && (
          <>
            <input type="date" name="start" value={start} onChange={handleFilterChange} aria-label="From" />
            <input type="date" name="end" value={end} onChange={handleFilterChange} aria-label="To" />
            <button type="button" className="btn btn-primary btn-sm" disabled={!start || !end} onClick={handleShowClick}>Show</button>
          </>
        )}
        <select name="compare" value={compare} onChange={handleCompareChange} className="admin-select" aria-label="Compare with">
          {COMPARISONS.map(comp => (
            <option key={comp.key} value={comp.key}>{comp.label}</option>
          ))}
        </select>
      </div>
      <button type="button" className="btn btn-primary btn-sm" disabled={!period || ordersLoading || Boolean(ordersError)} onClick={() => downloadCsv(generateOrdersCsv(), 'sales-orders.csv')}>
        Export this page of orders (CSV)
      </button>
    </div>
  );

  if (!period || loading || error) {
    return (
      <div>
        {filterBar}
        <div className="admin-card">
          {!period ? <p className="admin-muted">Choose a start and an end date, then press Show.</p>
            : loading ? 'Loading...' : <p className="form-error" role="alert">{error}</p>}
        </div>
      </div>
    );
  }

  const kpiData = kpiCards(summary);

  // Determine period bucket for chart title and unit
  let periodBucket = 'day';
  if (summary && summary.period) {
    periodBucket = summary.period.bucket;
  }

  return (
    <div>
      {filterBar}

      <AdminSalesSnapshot summary={summary} orders={orders} ordersLoading={ordersLoading} ordersError={ordersError} openDetail={openDetail} />

      <h2 className="sales-details-title">Details</h2>
      <details id="sales-figures" className="sales-detail">
        <summary>All figures and charts <span className="admin-muted">margin, discounts, freight, new and returning orders, charts as tables</span></summary>
        <div className="sales-detail-body">
      {/* KPI Cards */}
      {kpiData.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          {kpiData.map(card => (
            <div key={card.key} className="admin-card">
              <h3 className="admin-heading">{card.label}</h3>
              <p className="lead">{card.value}</p>
              <p className={`admin-muted tone-${card.tone}`}>{card.change}</p>
              {card.note && (
                <p className="admin-muted">{card.note}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {summary.kpis.orders === 0 && (
        <div className="admin-card">
          <h3 className="admin-heading">No sales in this period yet</h3>
          <p className="lead">Only live orders are counted.</p>
        </div>
      )}

      {/* Charts */}
      {summary.series && summary.series.length > 0 && (
        <>
          <AdminBars
            title={`Orders per ${periodBucket}`}
            series={seriesForBars(summary.series, 'orders')}
            field="value"
            unit={periodBucket === 'day' ? 'day' : 'week of'}
          />
          <p className="admin-muted">This chart shows the number of orders per {periodBucket}.</p>

          <AdminBars
            title="Sales (inc GST) per day"
            series={seriesForBars(summary.series, 'revenue_inc_cents')}
            field="value"
            unit={periodBucket === 'day' ? 'day' : 'week of'}
          />
          <p className="admin-muted">This chart shows sales (inc GST) per {periodBucket}.</p>
        </>
      )}

        </div>
      </details>

      <details id="sales-breakdowns" className="sales-detail">
        <summary>Best sellers and where sales came from <span className="admin-muted">products, brands, categories, suppliers, states, coupons, freight, customers, industries, leads</span></summary>
        <div className="sales-detail-body sales-detail-grid">
      {/* Tables */}
      {summary.top && (
        <>
          {/* Top Products */}
          {summary.top.product && summary.top.product.length > 0 && (
            <div className="admin-card">
              <h3 className="admin-heading">Top Products</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => downloadCsv(generateTopProductsCsv(), 'sales-top-products.csv')}
              >
                Download CSV
              </button>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Items sold</th>
                      <th>Sales ex GST</th>
                      <th>Margin ex GST</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.top.product.map((item, index) => (
                      <tr key={index}>
                        <td>{item.label}</td>
                        <td>{item.units}</td>
                        <td>{dollars(item.revenue_ex_cents)}</td>
                        <td>{dollars(item.margin_cents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Top Brands */}
          {summary.top.brand && summary.top.brand.length > 0 && (
            <div className="admin-card">
              <h3 className="admin-heading">Top Brands</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => downloadCsv(generateTopBrandsCsv(), 'sales-top-brands.csv')}
              >
                Download CSV
              </button>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Items sold</th>
                      <th>Sales ex GST</th>
                      <th>Margin ex GST</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.top.brand.map((item, index) => (
                      <tr key={index}>
                        <td>{item.label}</td>
                        <td>{item.units}</td>
                        <td>{dollars(item.revenue_ex_cents)}</td>
                        <td>{dollars(item.margin_cents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Top Categories */}
          {summary.top.category && summary.top.category.length > 0 && (
            <div className="admin-card">
              <h3 className="admin-heading">Top Categories</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => downloadCsv(generateTopCategoriesCsv(), 'sales-top-categories.csv')}
              >
                Download CSV
              </button>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Items sold</th>
                      <th>Sales ex GST</th>
                      <th>Margin ex GST</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.top.category.map((item, index) => (
                      <tr key={index}>
                        <td>{item.label}</td>
                        <td>{item.units}</td>
                        <td>{dollars(item.revenue_ex_cents)}</td>
                        <td>{dollars(item.margin_cents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Top Suppliers */}
          {summary.top.supplier && summary.top.supplier.length > 0 && (
            <div className="admin-card">
              <h3 className="admin-heading">Top Suppliers</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => downloadCsv(generateTopSuppliersCsv(), 'sales-top-suppliers.csv')}
              >
                Download CSV
              </button>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Items sold</th>
                      <th>Sales ex GST</th>
                      <th>Margin ex GST</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.top.supplier.map((item, index) => (
                      <tr key={index}>
                        <td>{item.label}</td>
                        <td>{item.units}</td>
                        <td>{dollars(item.revenue_ex_cents)}</td>
                        <td>{dollars(item.margin_cents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Breakdowns */}
          {summary.breakdowns && (
            <>
              {/* By State */}
              {summary.breakdowns.state && summary.breakdowns.state.length > 0 && (
                <div className="admin-card">
                  <h3 className="admin-heading">By State</h3>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadCsv(generateBreakdownCsv('state'), 'sales-breakdown-state.csv')}
                  >
                    Download CSV
                  </button>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Orders</th>
                          <th>Sales inc GST</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.breakdowns.state.map((item, index) => (
                          <tr key={index}>
                            <td>{item.label}</td>
                            <td>{item.orders}</td>
                            <td>{dollars(item.revenue_inc_cents)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* By Coupon */}
              {summary.breakdowns.coupon && summary.breakdowns.coupon.length > 0 && (
                <div className="admin-card">
                  <h3 className="admin-heading">By Coupon</h3>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadCsv(generateBreakdownCsv('coupon'), 'sales-breakdown-coupon.csv')}
                  >
                    Download CSV
                  </button>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Orders</th>
                          <th>Sales inc GST</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.breakdowns.coupon.map((item, index) => (
                          <tr key={index}>
                            <td>{item.label}</td>
                            <td>{item.orders}</td>
                            <td>{dollars(item.revenue_inc_cents)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* By Freight */}
              {summary.breakdowns.freight && summary.breakdowns.freight.length > 0 && (
                <div className="admin-card">
                  <h3 className="admin-heading">By Freight</h3>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadCsv(generateBreakdownCsv('freight'), 'sales-breakdown-freight.csv')}
                  >
                    Download CSV
                  </button>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Orders</th>
                          <th>Sales inc GST</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.breakdowns.freight.map((item, index) => (
                          <tr key={index}>
                            <td>{item.label}</td>
                            <td>{item.orders}</td>
                            <td>{dollars(item.revenue_inc_cents)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* By Customer Type */}
              {summary.breakdowns.customer_type && summary.breakdowns.customer_type.length > 0 && (
                <div className="admin-card">
                  <h3 className="admin-heading">By Customer Type</h3>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadCsv(generateBreakdownCsv('customer_type'), 'sales-breakdown-customer-type.csv')}
                  >
                    Download CSV
                  </button>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Orders</th>
                          <th>Sales inc GST</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.breakdowns.customer_type.map((item, index) => (
                          <tr key={index}>
                            <td>{item.label}</td>
                            <td>{item.orders}</td>
                            <td>{dollars(item.revenue_inc_cents)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* By Industry */}
              {summary.breakdowns.industry && summary.breakdowns.industry.length > 0 && (
                <div className="admin-card">
                  <h3 className="admin-heading">By Industry</h3>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadCsv(generateBreakdownCsv('industry'), 'sales-breakdown-industry.csv')}
                  >
                    Download CSV
                  </button>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Orders</th>
                          <th>Sales inc GST</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.breakdowns.industry.map((item, index) => (
                          <tr key={index}>
                            <td>{item.label}</td>
                            <td>{item.orders}</td>
                            <td>{dollars(item.revenue_inc_cents)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Leads by Industry */}
              {summary.leads_by_industry && summary.leads_by_industry.length > 0 && (
                <div className="admin-card">
                  <h3 className="admin-heading">Leads by Industry</h3>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Industry</th>
                          <th>Leads</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.leads_by_industry.map((item, index) => (
                          <tr key={index}>
                            <td>{item.label}</td>
                            <td>{item.leads}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

        </div>
      </details>

      <details id="sales-orders" className="sales-detail">
        <summary>All orders in the period <span className="admin-muted">search, pages and CSV</span></summary>
        <div className="sales-detail-body">
      {/* Orders Table */}
      <div className="admin-card">
        <h3 className="admin-heading">Orders</h3>
        <form onSubmit={handleSearch} style={{ marginBottom: '12px' }}>
          <input
            type="text"
            placeholder="Search by name or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="admin-input"
          />
          <button type="submit" className="btn btn-primary btn-sm">Search</button>
        </form>
        {ordersLoading ? <p className="admin-muted" role="status">Loading...</p> : null}
        {ordersError ? <p className="form-error" role="alert">{ordersError}</p> : null}

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Buyer</th>
                <th>State</th>
                <th>Items</th>
                <th>Total</th>
                <th>Discount</th>
                <th>Coupon</th>
              </tr>
            </thead>
            <tbody>
              {orders.orders && orders.orders.map((order) => (
                <tr key={order.id}>
                  <td>{formatDateTime(order.created_at)}</td>
                  <td>{order.name}</td>
                  <td>{order.state}</td>
                  <td>{order.units}</td>
                  <td>{dollars(order.total_cents)}</td>
                  <td>{dollars(order.discount_cents)}</td>
                  <td>{order.coupon || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={ordersLoading || Boolean(ordersError)}
            onClick={() => downloadCsv(generateOrdersCsv(), 'sales-orders.csv')}
          >
            Download this page (CSV)
          </button>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={ordersLoading || page <= 1}
              onClick={() => handlePageChange(page - 1)}
            >
              Previous
            </button>
            <span>Page {page}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={ordersLoading || (orders.orders && orders.orders.length < 50)}
              onClick={() => handlePageChange(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

        </div>
      </details>

      {/* Not tracked */}
      {summary.not_tracked && summary.not_tracked.length > 0 && (
        <div className="admin-card">
          <h3 className="admin-heading">Not tracked yet</h3>
          <p className="lead">These items need extra tracking and are not guessed.</p>
          <ul>
            {summary.not_tracked.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}