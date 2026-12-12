'use client';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import ConnectionInstructions from '@/components/ConnectionInstructions';
import { instructionsFor } from '@/lib/connectionInstructions';
import { ACCOUNTING_KEYS } from '@/lib/accountingPlatforms';

// The Help button on each accounting platform's card under Connections. The steps and their sources (each
// platform's own developer pages) are in lib/connectionInstructions.js.
export default function AccountingSetupHelp({ connectionKey, redirectUri }) {
  const help = instructionsFor(connectionKey);
  if (!ACCOUNTING_KEYS.includes(connectionKey) || !help) return null;
  return (
    <AdminHelpIcon label="Help">
      <h4>{help.title}: connecting</h4>
      {redirectUri ? <p>Redirect address for this website: <code>{redirectUri}</code></p> : null}
      <ConnectionInstructions connectionKey={connectionKey} />
      <h4>Where this lives</h4>
      <p>System &gt; Connections &gt; Services, Accounts and payments. Secrets are stored encrypted and never shown again; a blank box keeps the saved value.</p>
    </AdminHelpIcon>
  );
}
