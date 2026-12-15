import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminChangePassword from '@/components/AdminChangePassword';
import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminPasskeys from '@/components/AdminPasskeys';
import AdminShell from '@/components/AdminShell';
import AdminSessionSettings from '@/components/AdminSessionSettings';
import AdminStaffUsers from '@/components/AdminStaffUsers';
import AdminPermissionSets from '@/components/AdminPermissionSets';
import AdminTabs from '@/components/AdminTabs';
import AdminTwoFactor from '@/components/AdminTwoFactor';
import { getStaffSession, staffMe, staffMfaStatus } from '@/lib/api/adminAuth';
import { listStaffUsers, fetchPermissionsCatalogue, listPermissionProfiles } from '@/lib/api/adminStaffUsers';
import { isSessionError, requireAdminToken } from '@/lib/adminPage';

export const metadata = {
  title: retitle('Your account|Teracom Solutions', BRAND),
};

export default async function AdminAccountPage() {
  const token = await requireAdminToken();

  let status = { enabled: false, backup_codes_left: 0 };
  let email = '';
  let meId = null;
  let staffRole = '';
  let loadError = '';
  try {
    const [me, mfa] = await Promise.all([staffMe(token), staffMfaStatus(token)]);
    email = me?.email || '';
    meId = me?.id || null;
    staffRole = me?.staff_role || '';
    status = mfa;
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    loadError = 'Unable to load your account from the backend.';
  }

  // Loaded on its own so an older backend without it leaves the page working.
  let session = null;
  try {
    session = await getStaffSession(token);
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    session = null;
  }

  // Load users only for platform_admin
  let users = null;
  let usersError = '';
  let catalogue = null;
  let permissionSets = [];
  if (staffRole === 'platform_admin') {
    try {
      users = await listStaffUsers(token);
      try { catalogue = await fetchPermissionsCatalogue(token); } catch (err) { if (isSessionError(err)) redirect('/admin/login'); catalogue = null; }
      try { permissionSets = await listPermissionProfiles(token); } catch (err) { if (isSessionError(err)) redirect('/admin/login'); permissionSets = []; }
    } catch (err) {
      if (isSessionError(err)) redirect('/admin/login');
      users = null;
      usersError = 'Unable to load the users.';
    }
  }

  const tabs = [
    {
      key: 'me',
      label: 'My account',
      content: (
        <>
          <AdminSessionSettings initial={session} />
          {loadError ? <p className="form-error" role="alert">{loadError}</p> : <> <AdminChangePassword mfaEnabled={Boolean(status?.enabled)} /> <AdminTwoFactor initialStatus={status} email={email} /> <AdminPasskeys /></>}
        </>
      )
    }
  ];

  if (staffRole === 'platform_admin') {
    tabs.push({
      key: 'users',
      label: 'Users',
      content: usersError ?
        <p className="form-error" role="alert">{usersError}</p> :
        <AdminStaffUsers initialUsers={users} currentId={meId} catalogue={catalogue} />
    });
    tabs.push({
      key: 'permission-sets',
      label: 'Operator permissions',
      content: <AdminPermissionSets initialSets={permissionSets} catalogue={catalogue} />
    });
  }

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Your account
        <AdminHelpIcon>
          <h4>Automatic sign-out</h4>
          <p>The console signs you out after the time you choose with no activity: 5, 10, 15 or 30 minutes, or 1, 2, 4 or 8 hours. Clicking, typing, scrolling or moving between pages starts the clock again. The time left is shown next to <strong>Sign out</strong>; a minute before the end a banner offers <strong>Stay signed in</strong>. The setting is yours alone and applies straight away.</p>
          <h4>Two-factor sign-in</h4>
          <p>A second step after your password: a six-digit code that changes every 30 seconds. It comes from an authenticator app on your phone (Google or Microsoft Authenticator, Authy, 1Password) or from Zoho Vault, which can hold the same secret and generate the codes for you. Both work at the same time because they share one secret.</p>
          <h4>Setting it up</h4>
          <p>Click <strong>Set up two-factor</strong>: scan the QR code with your app, or copy the key into Zoho Vault as a time-based one-time password. Enter the code it shows to confirm. You are then given eight backup codes, shown once: each signs you in a single time if the phone or vault is not to hand. Save them in your password manager.</p>
          <h4>If you are locked out</h4>
          <p>Use a backup code at sign-in. With no codes left, an administrator can clear two-factor for your account on the server (scripts/reset_staff_mfa.py) and you set it up again.</p>
          <h4>Passkeys</h4>
          <p>A passkey is a phishing-resistant sign-in method using your device&apos;s built-in security (fingerprint, face scan, or PIN). You can add more than one passkey, name each one, and remove any you no longer need. Passkeys work at sign-in as an alternative to password plus two-factor code. Your password and two-factor remain as a fallback.</p>
          <h4>Change password</h4>
          <ul>
            <li>Enter your current password</li>
            <li>Then the new one twice</li>
            <li>At least 15 characters (or 8 when two-factor or a passkey is also in use), up to 128, any printable characters allowed</li>
            <li>Checked against a common-password blocklist and your own details</li>
            <li>When two-factor is on, the code from your app or a backup code is also needed</li>
          </ul>
          <p>This session stays signed in and every other signed-in session is signed out.</p>
          <h4>Users</h4>
          <ul>
            <li>The Users tab lists everyone who can sign in</li>
            <li>Add a user gives a temporary password shown once (copy it and give it to them privately; they change it under Change password)</li>
            <li>Edit changes name, email or role</li>
            <li>Permissions sets what a user can do: Administrators can do everything; a Limited access user gets No access, Read only or Read and write for each section, or starts from a preset (Manager, Viewer). The backend enforces it, and every change is in the Audit log</li>
            <li>Switch off stops someone signing in without deleting them</li>
            <li>Reset password gives a new temporary password and signs them out</li>
            <li>Reset two-factor clears their two-factor so they can set it up again</li>
            <li>Delete removes the account (their past actions stay in the log)</li>
            <li>You cannot switch off, reset or delete your own account, and there must always be at least one active Administrator</li>
          </ul>
        </AdminHelpIcon>
      </h1>
      <p className="lead">{email ? `Signed in as ${email}.` : 'Your sign-in settings.'}</p>

      <AdminTabs ariaLabel="Account sections" tabs={tabs} />
    </AdminShell>
  );
}
