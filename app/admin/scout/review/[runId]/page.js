import { BRAND, retitle } from '@/lib/brand';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import AdminReviewRunDetail from '@/components/AdminReviewRunDetail';
import AdminNoAccess from '@/components/AdminNoAccess';
import AdminShell from '@/components/AdminShell';
import { fetchResearchRun } from '@/lib/api/adminScout';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';

export const metadata = {
  title: retitle('Scout Research Run|Teracom Solutions', BRAND),
};

export default async function AdminReviewRunPage({ params }) {
  const token = await requireAdminToken();
  const { runId } = await params;

  let run = null;
  let loadError = null;

  try {
    run = await fetchResearchRun(token, runId);
  } catch (err) {
    if (isSessionError(err)) {
      redirect('/admin/login');
    }
    if (isAccessError(err)) return <AdminNoAccess />;
    loadError = err.status === 404 ? 'Research run not found.' : 'Unable to load this research run.';
  }

  return (
    <AdminShell>
      <p className="admin-muted"><Link href="/admin/scout?tab=review" className="admin-link">&larr; Review Queue</Link></p>
      {loadError ? <p className="form-error" role="alert">{loadError}</p> : <AdminReviewRunDetail run={run} />}
    </AdminShell>
  );
}
