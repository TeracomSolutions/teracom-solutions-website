import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminSeoOverview from '@/components/AdminSeoOverview';
import AdminSeoTabs from '@/components/AdminSeoTabs';
import AdminNoAccess from '@/components/AdminNoAccess';
import AdminShell from '@/components/AdminShell';
import { fetchIndexingSummary, fetchPerformance } from '@/lib/api/adminSeoInsights';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';

export const metadata = {
  title: retitle('Website Data|Teracom Solutions', BRAND),
};

export default async function AdminSeoOverviewPage() {
  const token = await requireAdminToken();

  let initial = { connected: true, stats: null, status: null, counts: {}, titles: {} };
  let indexing = null;
  let loadError = '';
  const refused = new Set();
  const unlessRefused = (part) => (err) => {
    if (!isAccessError(err)) throw err;
    refused.add(part);
    return null;
  };
  try {
    [initial, indexing] = await Promise.all([
      fetchPerformance(token).catch(unlessRefused('search')),
      fetchIndexingSummary(token).catch(unlessRefused('indexing')),
    ]);
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    loadError = 'Unable to load the Search figures from the backend.';
  }
  if (refused.size === 2) return <AdminNoAccess />;

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Website Data
        <AdminHelpIcon>
          <h4>What this page is for</h4>
          <p>How Google shows the website, and what to do to get more visitors from it. The figures come from Google Search Console (connected under Connections) and are pulled once a day; <strong>Refresh</strong> pulls them again now.</p>
          <h4>The numbers</h4>
          <ul>
            <li><strong>Clicks from Google</strong> - people who clicked the site in Google&apos;s results.</li>
            <li><strong>Times shown in Google</strong> - how often the site appeared in results, whether or not anyone clicked.</li>
            <li><strong>Click rate</strong> - clicks as a share of the times shown.</li>
            <li><strong>Average position</strong> - where the site appears in the results: 1 is the very top; page one is 1 to 10. Lower is better.</li>
          </ul>
          <p>Each is the last 28 days against the 28 before. The charts show each week since July, so you can see whether things are recovering.</p>
          <h4>The tabs</h4>
          <ul>
            <li><strong>Opportunities</strong> - searches and pages worth working on, with the extra clicks each could earn.</li>
            <li><strong>Titles</strong> - page titles and descriptions suggested to earn more clicks; a yes puts them on the website at once.</li>
            <li><strong>Indexing</strong> - whether Google has each page, and why not when it has not.</li>
            <li><strong>Health</strong> - the website&apos;s own pages checked every week for broken pages and links, missing or repeated titles and slow pages.</li>
            <li><strong>Shopping</strong> - which store products are ready to be sent to Google Shopping, and what stops the others.</li>
            <li><strong>Analytics</strong> - how shoppers move from product to purchase, where visits come from and which pages bring orders.</li>
            <li><strong>Redirects</strong> - old addresses from the old shop that Google still shows, and where each now goes.</li>
          </ul>
        </AdminHelpIcon>
      </h1>
      <p className="lead">How Google shows the website, and what to work on to get more visitors from it.</p>
      <AdminSeoTabs />

      {loadError ? <p className="form-error" role="alert">{loadError}</p> : (
        <>
          {refused.has('search') ? <p className="form-error" role="status">You do not have access to the Search figures. Open the Indexing tab for whether Google has each page.</p> : null}
          {refused.has('indexing') ? <p className="form-error" role="status">You do not have access to Indexing, so Pages in Google below shows 0 whatever the real number is.</p> : null}
          {refused.has('search') ? null : <AdminSeoOverview initial={initial} indexing={indexing} />}
        </>
      )}
    </AdminShell>
  );
}
