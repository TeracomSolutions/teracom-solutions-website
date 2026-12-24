import { BRAND, retitle } from '@/lib/brand';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import AdminFormDelivery from '@/components/AdminFormDelivery';
import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminNoAccess from '@/components/AdminNoAccess';
import AdminShell from '@/components/AdminShell';
import { fetchFormDelivery, fetchFormEdits, fetchFormSubmissions } from '@/lib/api/forms';
import { hasEdits } from '@/lib/onlineForms/edits';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';
import { setAdminZone } from '@/lib/adminFormat';
import { zoneFor } from '@/lib/api/adminTime';
import { ONLINE_FORMS } from '@/lib/onlineForms';

export const metadata = {
  title: retitle('Forms|Teracom Solutions', BRAND),
};

const STATUS_LABELS = { new: 'New', in_progress: 'In progress', done: 'Done', cancelled: 'Cancelled' };

// Fixed to Australia/Melbourne. This is a server component; the formatted text
// is rendered once and never re-evaluated in the browser.
const when = (value) =>
  value ? new Date(value).toLocaleString('en-AU', { timeZone: 'Australia/Melbourne', timeZoneName: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

// Forms customers fill in and sign on the website (lib/onlineForms), newest first.
export default async function AdminFormsPage({ searchParams }) {
  const token = await requireAdminToken();
  setAdminZone(await zoneFor(token));
  const search = (await searchParams) || {};
  const formKey = ONLINE_FORMS.some((f) => f.key === search.form) ? search.form : '';
  const status = STATUS_LABELS[search.status] ? search.status : '';
  const q = String(search.q || '').slice(0, 100);

  let rows = [];
  let loadError = null;
  try {
    const data = await fetchFormSubmissions(token, { formKey, status, q });
    rows = data?.submissions || [];
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    if (isAccessError(err)) return <AdminNoAccess />;
    loadError = 'Unable to load the forms from the backend.';
  }
  let edits = null;
  try {
    edits = (await fetchFormEdits(token))?.forms || {};
  } catch {
    edits = null;
  }
  let delivery = null;
  try {
    delivery = await fetchFormDelivery(token);
  } catch {
    delivery = null;
  }

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Forms
        <AdminHelpIcon>
          <h4>What this section is for</h4>
          <p>Forms customers fill in and sign on the website, such as the monitoring commissioning form, newest first.</p>
          <ul>
            <li><strong>Reference</strong> - what the customer was given and quotes back, such as MC-7F3A2C. Click it to open the form.</li>
            <li><strong>Signed copy</strong> - a PDF made the moment the form arrived, with the answers, the version of the terms accepted and the signature. It is emailed to the customer, goes to every place under Where forms go, and never changes.</li>
            <li><strong>Status</strong> - New until someone works on it; set In progress, Done or Cancelled and add notes on the form itself. Changes go in the audit log.</li>
            <li><strong>Filters</strong> - choose a form or a status, or search by reference, name, email or company.</li>
            <li><strong>The forms</strong> - the forms customers can fill in: View opens it on the website, Open shows it here with a preview and lets an administrator change its wording, questions and agreement.</li>
            <li><strong>Where forms go</strong> - below the list: the email addresses, the network folder and other places Teracom&apos;s copies go, for all forms or for one form. The customer always gets their own copy.</li>
          </ul>
        </AdminHelpIcon>
      </h1>
      <p className="lead">Forms customers filled in and signed on the website, with the signed copies and attached files.</p>

      <details className="connection-group" open={false}>
        <summary>
          <h2>The forms</h2>
          <span className="admin-muted">{ONLINE_FORMS.length} forms, {ONLINE_FORMS.filter((f) => f.live).length} live</span>
        </summary>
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
      </details>

      <h2 className="admin-subheading">Signed forms</h2>
      <form className="admin-refresh" method="get">
        <label>
          Form
          <select name="form" defaultValue={formKey}>
            <option value="">All forms</option>
            {ONLINE_FORMS.map((f) => <option key={f.key} value={f.key}>{f.title}</option>)}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">Any</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label>
          Search
          <input name="q" defaultValue={q} placeholder="Reference, name, email or company" />
        </label>
        <button type="submit" className="btn btn-secondary btn-sm">Show</button>
      </form>

      {loadError ? <p className="form-error" role="alert">{loadError}</p> : null}

      {!loadError && rows.length === 0 ? <p className="admin-muted">No forms yet{formKey || status || q ? ' match those filters' : ''}.</p> : null}

      {rows.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Received</th><th>Reference</th><th>Form</th><th>From</th><th>Status</th><th>Signed copy</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{when(row.created_at)}</td>
                  <td><Link className="admin-link" href={`/admin/forms/${row.id}`}>{row.reference}</Link></td>
                  <td>{row.form_title}</td>
                  <td className="wrap">
                    {row.company ? <>{row.company}<br /></> : null}
                    <span className="admin-muted">{row.name} &middot; <a className="admin-link" href={`mailto:${row.email}`}>{row.email}</a></span>
                  </td>
                  <td><span className={`admin-status is-${row.status}`}>{STATUS_LABELS[row.status] || row.status}</span></td>
                  <td>{row.has_pdf ? <a className="admin-link" href={`/api/admin/forms/${row.id}/pdf`} target="_blank" rel="noopener">PDF</a> : <span className="admin-muted">None</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {delivery ? (
        <AdminFormDelivery initial={delivery} forms={ONLINE_FORMS.map((f) => ({ key: f.key, title: f.title, live: f.live !== false }))} />
      ) : (
        <p className="admin-muted">Where forms go could not be loaded from the backend.</p>
      )}
    </AdminShell>
  );
}
