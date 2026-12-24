import { BRAND, retitle } from '@/lib/brand';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import AdminCatalogGrid from '@/components/AdminCatalogGrid';
import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminNoAccess from '@/components/AdminNoAccess';
import AdminShell from '@/components/AdminShell';
import AdminStoreTabs from '@/components/AdminStoreTabs';
import { fetchSupplierPricing } from '@/lib/api/adminPricing';
import { fetchFacets, fetchSheet } from '@/lib/api/adminSheet';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';
import { DEFAULT_FILTERS, sheetParams } from '@/lib/sheetQuery';

export const metadata = {
  title: retitle('Store Catalog|Teracom Solutions', BRAND),
};

// The catalogue as one working sheet, 100 products at a time: every column,
// edited in place, with cost, RRP, margin and the tier prices side by side.
// The first page comes with the page; searching, filtering and paging load
// the rest from the backend.
export default async function AdminCatalogPage() {
  const token = await requireAdminToken();

  let initial = { total: 0, skip: 0, limit: 100, tiers: [], products: [] };
  let facets = { total: 0, active: 0, live: 0, categories: [] };
  let suppliers = [];
  let suppliersRefused = false;
  let loadError = '';

  try {
    const [sheet, facetCounts, supplierSummaries] = await Promise.all([
      fetchSheet(token, sheetParams(DEFAULT_FILTERS)),
      fetchFacets(token),
      fetchSupplierPricing(token).catch((err) => {
        if (!isAccessError(err)) throw err;
        suppliersRefused = true;
        return [];
      }),
    ]);
    initial = sheet;
    facets = facetCounts;
    suppliers = supplierSummaries;
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    if (isAccessError(err)) return <AdminNoAccess />;
    loadError = 'Unable to load the catalogue from the backend.';
  }

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Store Catalog
        <AdminHelpIcon>
          <h4>What this page is for</h4>
          <p>Every product the store can sell, in one sheet you can flick through and correct. Products arrive here from supplier price lists (Store → Data Feeds → a supplier → <em>Import into store</em>, or an automatic feed) and from <em>Add product</em> for a one-off that no feed carries.</p>
          <h4>Going live</h4>
          <p>Imported products start <strong>offline</strong>: they are in the catalogue but not on the website. Tick the ones you want and press <em>Go live</em>; they appear in the store within five minutes, under their category and in New Arrivals. <em>Take offline</em> removes ticked products from the website without losing them. The <strong>Website</strong> column and filter show which are live. Start with a few, check their photos and prices on the website, then put the rest live. A product with no photo or description is not put live straight away: it is looked up on its manufacturer&apos;s website first (see <em>Photos &amp; text</em>) and goes live when it has both.</p>
          <h4>Finding and ticking products</h4>
          <p>The sheet shows 100 products at a time. <em>Search</em>, the filters and the page buttons under the sheet find what you want, and every page is sorted by name. The box at the top of the first column ticks every product on the page; then <em>Tick all</em> and the number matching ticks every product the filters match, on every page. Ticks and unsaved edits stay while you change page or filters.</p>
          <h4>Columns</h4>
          <ul>
            <li><strong>Cost</strong> is what the supplier charges us, ex GST. <strong>RRP</strong> is the shelf price, inc GST; <strong>Ex GST</strong> is RRP ÷ 1.1.</li>
            <li><strong>Margin</strong> is Ex GST minus Cost, in dollars and as a percentage of Ex GST. Red is below cost, amber under 15%.</li>
            <li><strong>Member / Silver / Gold / Platinum</strong> are what each customer tier pays: cost plus that tier&apos;s markup from the Pricing page, plus GST, even above the supplier&apos;s RRP.</li>
            <li><strong>Category</strong> is the store category the product is listed under. For feed products it comes from the supplier&apos;s category, mapped on the supplier&apos;s Data Feeds page.</li>
            <li><strong>Active</strong> off takes a product out of the store without losing it: the row stays so a re-import updates it rather than duplicating it, and its history survives. An inactive row shows <em>Delete permanently</em> if you really want it gone -- but if a supplier feed still lists the SKU, the next pull creates it again.</li>
          </ul>
          <h4>Editing</h4>
          <p>Type straight into a row -- name, brand, category, supplier, cost, RRP, stock, active -- and its <em>Save</em> button appears; each save is recorded in the audit log with the before and after values.</p>
          <h4>Re-price from cost</h4>
          <p>Sets RRP = Cost × (1 + markup) × 1.1 (GST), rounded to the nearest 5 cents, for every product the filters match (on all pages) or for one supplier. <em>Preview</em> shows how many would change and a few examples; nothing moves until you click <em>Apply</em>. Products without a cost are skipped.</p>
          <h4>Export</h4>
          <p><em>Export CSV</em> downloads every product the filters match, on all pages, with every column.</p>
        </AdminHelpIcon>
      </h1>
      <p className="admin-muted"><Link href="/admin/catalog/merge" className="admin-link">Merge duplicate products</Link> (the same product from two suppliers)</p>
      <AdminStoreTabs />
      <p className="lead">Every product with cost, RRP, margin and tier prices. Tick products and press Go live to put them on the website; edit in place, add a one-off, or re-price a set from cost.</p>

      {loadError ? <p className="form-error" role="alert">{loadError}</p> : (
        <>
          {suppliersRefused ? <p className="form-error" role="status">You do not have access to Pricing, which holds the supplier list, so suppliers are not shown below. Saving a product leaves its supplier as it is.</p> : null}
          <AdminCatalogGrid initial={initial} facets={facets} suppliers={suppliers} />
        </>
      )}
    </AdminShell>
  );
}