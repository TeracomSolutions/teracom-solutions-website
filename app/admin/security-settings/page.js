import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminSecuritySettings from '@/components/AdminSecuritySettings';
import AdminShell from '@/components/AdminShell';
import { backendFetch } from '@/lib/api/client';
import { isSessionError, requireAdminToken } from '@/lib/adminPage';

export const metadata = {
  title: retitle('Sign-in security|Teracom Solutions', BRAND),
};

async function loadSecuritySettings(token) {
  try {
    return await backendFetch('/admin/security/settings', { token });
  } catch {
    // Return defaults if the backend does not yet support this endpoint
    return { max_failed_attempts: 3, lock_minutes: 15, require_passkeys_for_admins: false };
  }
}

export default async function AdminSecuritySettingsPage() {
  const token = await requireAdminToken();

  let initial;
  try {
    initial = await loadSecuritySettings(token);
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    initial = { max_failed_attempts: 3, lock_minutes: 15, require_passkeys_for_admins: false };
  }

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Sign-in security
        <AdminHelpIcon>
          <h4>Failed sign-in lockout</h4>
          <p>After too many failed sign-in attempts from the same IP address, an account is temporarily locked. The owner receives one email notification. An administrator can unlock the account at once. Every lock and unlock is logged in the Audit log.</p>
          <ul>
            <li><strong>Failed sign-in attempts before a temporary lock</strong>: how many failures trigger a lock (default 3)</li>
            <li><strong>Lock time</strong>: how long the account stays locked (default 15 minutes)</li>
            <li>Counting is per account and per IP address</li>
          </ul>
          <h4>Require passkeys for administrators</h4>
          <p>When this setting is on, every administrator must have at least one passkey registered before they can sign in. Passkeys are phishing-resistant (NIST SP 800-63B-4). Password plus two-factor remains as a fallback for non-administrator accounts.</p>
        </AdminHelpIcon>
      </h1>
      <p className="lead">Settings for failed sign-in lockout and passkey requirements.</p>

      <AdminSecuritySettings initial={initial} />
    </AdminShell>
  );
}
