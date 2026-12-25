import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminNoAccess from '@/components/AdminNoAccess';
import AdminShell from '@/components/AdminShell';
import AdminSocialCalendar from '@/components/AdminSocialCalendar';
import AdminSocialCustomers from '@/components/AdminSocialCustomers';
import AdminSocialPosting from '@/components/AdminSocialPosting';
import AdminTabs from '@/components/AdminTabs';
import Link from 'next/link';
import { listCustomers } from '@/lib/api/adminCustomers';
import { getCadence, listSocialAccounts, listSocialUpdates } from '@/lib/api/adminSocial';
import { connectOutcome } from '@/lib/socialFormat';
import { listSpecials } from '@/lib/api/adminSpecials';
import { SITE_ORIGIN } from '@/lib/seo';
import { specialPostDraft, specialsEmailDraft } from '@/lib/specials';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';

export const metadata = {
  title: retitle('Social|Teracom Solutions', BRAND),
};

export default async function AdminSocialPage(props) {
  const token = await requireAdminToken();
  const searchParams = await props.searchParams;
  const specialId = typeof searchParams?.special === 'string' ? searchParams.special : '';
  const specialsEmail = searchParams?.specials === 'email';
  // Back from Connect to X: ?x=connected, or ?x_error=<reason> when nothing was saved.
  const xOutcome = connectOutcome('x', 'X', searchParams);

  let accounts = [];
  let updates = [];
  let loadError = '';
  try {
    [accounts, updates] = await Promise.all([listSocialAccounts(token), listSocialUpdates(token)]);
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    if (isAccessError(err)) return <AdminNoAccess />;
    loadError = 'Unable to load the social accounts from the backend.';
  }

  // Loaded on its own: if the customer list fails, Accounts and Updates still work.
  let customers = null;
  let customersError = '';
  try {
    customers = await listCustomers(token, { page: 1, page_size: 100, sort: 'name' });
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    customersError = 'Unable to load the customer list from the backend.';
  }

  // The posting calendar settings, also on their own.
  let cadence = [];
  let cadenceError = '';
  try {
    cadence = await getCadence(token);
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    cadenceError = 'Unable to load the posting calendar settings.';
  }

  // Post it and Email trade customers on Store > Specials: the post comes already written.
  let draft = null;
  let draftError = '';
  if (specialId || specialsEmail) {
    try {
      const { promos } = await listSpecials(token);
      if (specialsEmail) {
        draft = specialsEmailDraft(promos, SITE_ORIGIN);
      } else {
        const promo = promos.find((p) => p.product_id === specialId);
        draft = promo ? specialPostDraft(promo, SITE_ORIGIN) : null;
      }
    } catch (err) {
      if (isSessionError(err)) redirect('/admin/login');
      draftError = 'The specials could not be loaded, so nothing has been written for you. Reload the page to try again.';
    }
  }

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Social
        <AdminHelpIcon>
          <h4>What this section is for</h4>
          <p>Our presence on <strong>LinkedIn, Facebook, Instagram, X, Snapchat and YouTube</strong>: the profile links the website footer shows, the accounts we can post to, <strong>Posting</strong> that goes out in one go to the networks and to customers who asked to hear from us, and the <strong>Customers</strong> those emails go to.</p>
          <h4>Accounts</h4>
          <p>The networks&apos; profile links and posting credentials are under <strong>Connections &gt; Social</strong>. Each card there has a <strong>Help</strong> button with that network&apos;s setup steps.</p>
          <h4>Posting</h4>
          <ul>
            <li>Write the title and text once, add a link if there is one, then add <strong>pictures</strong> (JPEG, PNG or WebP, up to 8 MB each, up to 20) or <strong>one video</strong> (MP4 or MOV, up to 100 MB). Each network takes what it allows: X up to 4 pictures, Facebook and Instagram up to 10.</li>
            <li>Tick where it goes. A network without posting credentials cannot be ticked; set it up under Connections &gt; Social first. <strong>Customer email</strong> goes to every customer who agreed to hear from us, to trade customers only (business accounts), or only to the pricing tiers you name, with an unsubscribe link in every email.</li>
            <li>Each ticked network has a tab with its <strong>preview</strong> and a <strong>checklist</strong> of what it will accept. Untick <em>Use the main text</em> to write different text for that network only.</li>
            <li><strong>Send now</strong> runs in the background; each network reports sent, failed or skipped within a minute. A <strong>scheduled</strong> post goes within 15 minutes of its time (Melbourne). The history links to each live post.</li>
            <li>Drafts and scheduled posts can be cancelled; sent ones stay as history.</li>
          </ul>
          <h4>Calendar</h4>
          <ul>
            <li>The month view shows what is scheduled (amber), sent (green) and failed (red), at its Melbourne time.</li>
            <li><strong>How often</strong> sets, per network, the most posts a day and a week, the hours between posts, and the preferred days and times.</li>
            <li><strong>Add to queue</strong> on Posting picks the next time that suits every ticked network, so posts go out regularly without crowding anyone.</li>
            <li>The starting settings: LinkedIn 3 a week, Facebook 4 a week, Instagram 3 a week, X up to 2 a day, one customer email a week.</li>
          </ul>
          <h4>Customers</h4>
          <ul>
            <li>Every customer account on the website: the ones brought across from the old store and everyone who has signed up since.</li>
            <li><strong>Updates</strong> says whether the customer receives email updates (they agreed), opted out, or was never asked. Only <strong>Receives updates</strong> customers get a Posting email.</li>
            <li><strong>Account</strong>: <em>Imported</em> means the account came from the old store and the customer has not set a password yet; <em>Login set</em> means they can sign in.</li>
            <li>The list is read-only. Consent is the customer&apos;s own choice, changed from the unsubscribe link in every email or from their account.</li>
          </ul>
        </AdminHelpIcon>
      </h1>
      <p className="lead">The social networks we post to, the updates sent to them and to our customers, and the customer list.</p>
      <p className="admin-muted">The accounts and their credentials are under <Link href="/admin/connections#social">Connections &gt; Social</Link>.</p>
      {xOutcome ? (
        xOutcome.ok
          ? <p className="form-note-banner" role="status">{xOutcome.text}</p>
          : <p className="form-error" role="alert">{xOutcome.text} <Link href="/admin/connections#social">Open the X card</Link> to try again.</p>
      ) : null}
      {draftError ? <p className="form-error" role="alert">{draftError}</p> : null}

      <AdminTabs
        ariaLabel="Social sections"
        tabs={[
          {
            key: 'posting',
            label: 'Posting',
            content: <AdminSocialPosting initialUpdates={updates} accounts={accounts} audienceCount={customers?.counts?.receives_updates} tradeCount={customers?.counts?.trade_receives_updates} topicCounts={customers?.counts?.by_topic} loadError={loadError} initialDraft={draft} />,
          },
          {
            key: 'calendar',
            label: 'Calendar',
            content: <AdminSocialCalendar initialCadence={cadence || []} loadError={cadenceError} />,
          },
          {
            key: 'customers',
            label: customers ? `Customers (${customers.counts.all})` : 'Customers',
            content: <AdminSocialCustomers initial={customers} loadError={customersError} />,
          },
        ]}
      />
    </AdminShell>
  );
}
