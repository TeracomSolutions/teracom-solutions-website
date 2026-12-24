import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminRaiseReturn from '@/components/AdminRaiseReturn';
import AdminReturns from '@/components/AdminReturns';
import AdminSalesTabs from '@/components/AdminSalesTabs';
import AdminNoAccess from '@/components/AdminNoAccess';
import AdminShell from '@/components/AdminShell';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';
import { fetchOrderReturns, fetchReturns } from '@/lib/api/adminReturns';

export const metadata = {
  title: retitle('Returns|Teracom Solutions', BRAND),
};

// Sales > Returns (Robert, 13 December 2026).
export default async function AdminReturnsPage({ searchParams }) {
  const token = await requireAdminToken();
  const { order = '' } = await searchParams;
  let returns = [];
  let error = '';
  let raise = null;
  try {
    returns = (await fetchReturns(token)).returns || [];
    if (/^[0-9a-f-]{36}$/i.test(order)) raise = await fetchOrderReturns(token, order);
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    if (isAccessError(err)) return <AdminNoAccess />;
    error = 'Unable to load returns from the backend.';
  }

  return (
    <AdminShell>
      <AdminSalesTabs />
      <h1 className="admin-heading">
        Returns
        <AdminHelpIcon>
          <h4>What this page is for</h4>
          <p>Every return on a store order, newest first, with the step it is waiting for. A customer asks from their account; staff can start one from an order (Start a return on the order page).</p>
          <h4>Step by step</h4>
          <ol>
            <li>A new request says <strong>Waiting for a decision</strong>. Write a note to the customer (how to send the goods back, or why not), tick <strong>Refund the freight too</strong> if it applies, then press <strong>Approve return</strong> or <strong>Do not approve</strong>. The customer is emailed the note.</li>
            <li>When the goods arrive, enter how many of each came back and untick <strong>Back in stock</strong> for anything that cannot be sold again, then press <strong>Goods received: raise the refund</strong>. The customer is emailed, and the refund and its credit note are made in Zoho. Items marked back in stock are put on the credit note as their Zoho item; the others are credited without it.</li>
            <li>No money moves yet. Press <strong>Approve the refund on the order</strong> and approve it there: the money goes back to the customer&apos;s card, the refund is recorded against the credit note in Zoho and the customer is emailed.</li>
          </ol>
          <p>If the refund could not be raised (for example another refund on the order is waiting), deal with that one, then press <strong>Raise the refund again</strong>. There is no restocking fee and no returns window.</p>
        </AdminHelpIcon>
      </h1>
      {raise ? <AdminRaiseReturn orderId={order} lines={raise.returnable || []} /> : null}
      <AdminReturns returns={returns} error={error} />
    </AdminShell>
  );
}
