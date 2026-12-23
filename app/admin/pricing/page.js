import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminPriceList from '@/components/AdminPriceList';
import AdminPricingManager from '@/components/AdminPricingManager';
import AdminPriceCheck from '@/components/AdminPriceCheck';
import AdminPricePublish from '@/components/AdminPricePublish';
import AdminRrpCap from '@/components/AdminRrpCap';
import AdminNoAccess from '@/components/AdminNoAccess';
import AdminShell from '@/components/AdminShell';
import AdminStoreTabs from '@/components/AdminStoreTabs';
import { fetchBands, fetchPriceCheck, fetchPublishStatus, fetchSupplierPricing, fetchTiers } from '@/lib/api/adminPricing';
import { fetchFacets, fetchSheet } from '@/lib/api/adminSheet';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';
import { DEFAULT_FILTERS, sheetParams } from '@/lib/sheetQuery';

export const metadata = {
  title: retitle('Pricing|Teracom Solutions', BRAND),
};

export default async function AdminPricingPage() {
  const token = await requireAdminToken();

  let tiers = [];
  let bandsResult = { sets: [] };
  let suppliers = [];
  let priceList = { total: 0, skip: 0, limit: 100, tiers: [], products: [] };
  let facets = { total: 0, active: 0, live: 0, categories: [] };
  let loadError = '';
  let publishStatus = null;
  const refused = new Set();
  const unlessRefused = (part, empty) => (err) => {
    if (!isAccessError(err)) throw err;
    refused.add(part);
    return empty;
  };

  try {
    [tiers, bandsResult, suppliers, priceList, facets, publishStatus] = await Promise.all([
      fetchTiers(token).catch(unlessRefused('pricing', tiers)),
      fetchBands(token).catch(unlessRefused('pricing', bandsResult)),
      fetchSupplierPricing(token).catch(unlessRefused('pricing', suppliers)),
      fetchSheet(token, sheetParams(DEFAULT_FILTERS)).catch(unlessRefused('catalog', priceList)),
      fetchFacets(token).catch(unlessRefused('catalog', facets)),
      fetchPublishStatus(token).catch(unlessRefused('pricing', null)),
    ]);
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    loadError = 'Unable to load pricing from the backend.';
  }
  if (refused.size === 2) return <AdminNoAccess />;

  // The latest price check, loaded on its own so the rest of the page works without it.
  let priceCheck = null;
  try {
    priceCheck = await fetchPriceCheck(token);
  } catch {
    priceCheck = null;
  }

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Pricing
        <AdminHelpIcon>
          <h4>What this page is for</h4>
          <p>One place to see the whole price list and decide what each customer tier pays. A tier pays our <strong>cost</strong> (ex GST, from the supplier&apos;s feed) plus a <strong>markup</strong>, plus GST, rounded to the nearest 5 cents -- so every sale carries a known margin. A tier price follows the markup even above the supplier&apos;s <strong>RRP</strong>, except for brands and supplier feeds ticked under <strong>Cap at RRP</strong>. Products with no cost sell at RRP.</p>
          <h4>Cap at RRP</h4>
          <p>Tick a supplier feed or a brand and press <em>Save Cap at RRP</em>: its tier prices then never go above the supplier&apos;s RRP, and never below cost plus GST. Nothing is capped until you tick it. Then press <em>Make prices live now</em>.</p>
          <h4>Markup on cost by tier</h4>
          <p>The default markup for Member, Silver, Gold and Platinum. Member is any signed-in customer without a tier; Silver, Gold and Platinum come from the customer&apos;s account (the Zoho import brought them across). Visitors who are not signed in see RRP. Clear a box and save to make that tier pay RRP.</p>
          <h4>Markup by cost band</h4>
          <p>Cheap items can carry a bigger markup than dear ones. Each row is a band of <strong>cost ex GST</strong>: type the cost it stops below, then a markup for each tier. The last row has no limit and covers every higher cost. For example: under $100, Member 40%; under $1,000, Member 25%; $1,000 and over, Member 8%. Press <em>+ Add a band</em> for another row.</p>
          <p>Bands are kept <strong>per supplier</strong>. Pick a supplier in the list to give it its own bands; <em>All suppliers (default)</em> covers every supplier that has none of its own for that cost and tier. A blank box goes on to the default bands, then the supplier&apos;s markup below, then the tier markup above. A ✓ beside a name means it has bands. Prices follow the markup even above the supplier&apos;s RRP, and a saved change reaches the website when you press Make prices live now at the top of this page (otherwise within about an hour).</p>
          <h4>Per-supplier markups</h4>
          <p>A distributor&apos;s margin is not a manufacturer&apos;s, so a supplier can have its own markup per tier. Blank means the tier markup applies. Also shows each supplier&apos;s product count and when its price list was last imported.</p>
          <h4>Price list</h4>
          <p>Every active product with cost, RRP, each tier&apos;s price (supplier markup first, tier markup otherwise), whether it is live on the website, and when it was last imported. It shows 100 products at a time: use the page buttons under the list, click a heading to sort every product by it, filter by supplier, search by SKU, name or category, or show only what is live. Products come in through <strong>Data Feeds</strong>, and go on the website from <strong>Catalog</strong> with <em>Go live</em>.</p>
          <p>Every change here is recorded in the audit log, and Make prices live now at the top of this page puts new prices on the website straight away (otherwise it picks them up within about an hour).</p>
        </AdminHelpIcon>
      </h1>
      <AdminStoreTabs />
      <p className="lead">What each customer tier pays on top of our cost, per-supplier markups, and the whole price list at every tier.</p>

      {refused.has('pricing') ? <p className="form-error" role="status">You do not have access to Pricing (markups, cost bands and Make prices live). The price list is below.</p> : (
        <>
          <AdminPricePublish initial={publishStatus} />
          <AdminPriceCheck initial={priceCheck} />
          <AdminRrpCap />
        </>
      )}

      {loadError ? <p className="form-error" role="alert">{loadError}</p> : (
        <>
          {refused.has('catalog') ? <p className="form-error" role="status">You do not have access to Catalog, so the price list at the bottom of this page is empty.</p> : null}
          {refused.has('pricing') ? <AdminPriceList initial={priceList} facets={facets} suppliers={suppliers} reloadKey={0} /> : (
            <AdminPricingManager tiers={tiers} bandSets={bandsResult.sets} suppliers={suppliers} priceList={priceList} facets={facets} />
          )}
        </>
      )}
    </AdminShell>
  );
}