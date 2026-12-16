import { BRAND, retitle } from '@/lib/brand';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminShell from '@/components/AdminShell';
import { fetchFormEdits } from '@/lib/api/forms';
import { hasEdits } from '@/lib/onlineForms/edits';
import { isSessionError, requireAdminToken } from '@/lib/adminPage';
import { setAdminZone } from '@/lib/adminFormat';
import { zoneFor } from '@/lib/api/adminTime';
import { ONLINE_FORMS } from '@/lib/onlineForms';

export const metadata = {
  title: retitle('The forms|Teracom Solutions', BRAND),
};

const when = (value) =>
  value ? new Date(value).toLocaleString('en-AU', { timeZone: 'Australia/Melbourne', timeZoneName: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

// Lists the forms customers fill in and sign on the website. Open shows each form
// with a preview and lets an administrator change its wording, questions and agreement.
export default async function AdminFormTemplatesPage() {
  const token = await requireAdminToken();
  setAdminZone(await zoneFor(token));

  let edits = null;
  try {
    edits = (await fetchFormEdits(token))?.forms || {};
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    edits = null;
  }

  return (
    <AdminShell>
      <p className="admin-muted"><Link className="admin-link" href="/admin/forms">Forms</Link></p>
      <h1 className="admin-heading">
        The forms
        <AdminHelpIcon>
          <h4>What this page is for</h4>
          <p>The forms customers fill in and sign on the website. Open a form to read it, preview it and change its wording, questions and agreement.</p>
        </AdminHelpIcon>
      </h1>
      <p className="lead">{ONLINE_FORMS.length} forms, {ONLINE_FORMS.filter((f) => f.live).length} live.</p>

      <div className="admin-table-wrap">
        <table className="admin-table admin-table-compact">
          <thead>
            <tr><th>Form</th><th>Reference</th><th>On the website</th><th>Changes</th><th></th></tr>
          </thead>
          <tbody>
            {ONLINE_FORMS.map((f) => {
              const e = edits ? edits[f.key] : null;
              return (
                <tr key={f.key}>
                  <td><Link className="admin-link" href={`/admin/forms/templates/${f.key}`}>{f.title}</Link></td>
                  <td>{f.referencePrefix}-</td>
                  <td><span className={`admin-status ${f.live ? 'is-done' : 'is-new'}`}>{f.live ? 'Live' : 'Preview only'}</span></td>
                  <td className="admin-muted">{edits === null ? 'Unknown' : hasEdits(e) ? `Changed (${when(e.updated_at)})` : 'As built'}</td>
                  <td className="admin-actions-cell">
                    <a className="admin-link" href={f.live ? `/forms/${f.key}` : `/forms/${f.key}?preview=1`} target="_blank" rel="noopener">View</a>
                    {' · '}
                    <Link className="admin-link" href={`/admin/forms/templates/${f.key}`}>Open</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
