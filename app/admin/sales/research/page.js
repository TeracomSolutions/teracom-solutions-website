import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminShell from '@/components/AdminShell';
import AdminSalesTabs from '@/components/AdminSalesTabs';
import AdminSalesResearch from '@/components/AdminSalesResearch';

import { isSessionError, requireAdminToken } from '@/lib/adminPage';

export const metadata = {
  title: retitle('Sales research|Teracom Solutions', BRAND),
};

// Sales > Research (Robert, 29 and 30 November 2026): overseas best sellers, whether Australia has them, and
// drop-ship suppliers. Backend services/sales_research.py.
export default async function AdminSalesResearchPage() {
  const token = await requireAdminToken();
  if (isSessionError(token)) {
    redirect('/admin/login');
  }

  return (
    <AdminShell>
      <AdminSalesTabs />
      <h1 className="admin-heading">
        Sales research
        <AdminHelpIcon>
          <h4>What this page is for</h4>
          <p>Finding products that sell well overseas but are hard to buy in Australia, and a drop-ship supplier that can send them, so they can be added to the store.</p>
          <h4>What a run does</h4>
          <p>It searches the web for overseas best-seller and trend lists on your topic, and our own AI model names the products those results show. For each product it checks eBay Australia (listings from Australian sellers), Amazon Australia (matching products and sales rank) and our own store, then searches CJ Dropshipping and AliExpress for the same product, with the cost, shipping to Australia for the best match and our price at the Marketplace markup.</p>
          <h4>What it costs</h4>
          <p>Nothing: the web search is our own SearXNG service and the AI model is our own. Paid AI is only used when you tick the box for that run.</p>
          <h4>Nothing is listed for you</h4>
          <p><strong>Make draft</strong> adds the supplier product as an unpublished draft. Check and approve it on Store &gt; Marketplace before it can go live.</p>
        </AdminHelpIcon>
      </h1>
      <p className="lead">What sells overseas that Australia does not have yet, and who can drop-ship it.</p>
      <AdminSalesResearch />
    </AdminShell>
  );
}
