'use client';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import ConnectionInstructions from '@/components/ConnectionInstructions';
import { instructionsFor, NOT_BUILT, UNBUILT_SUPPLIERS } from '@/lib/connectionInstructions';
import { ACCOUNTING_KEYS } from '@/lib/accountingPlatforms';

// The Help button on each Connections card. The steps, and the provider pages they were taken from, are in
// lib/connectionInstructions.js (Robert, 13 December 2026: every step from the provider's own page).
// The accounting cards have their own Help (AccountingSetupHelp), drawn from the same list.
export function hasSetupHelp(key) {
  return !ACCOUNTING_KEYS.includes(key) && (Boolean(instructionsFor(key)) || UNBUILT_SUPPLIERS.includes(key));
}

export default function ConnectionSetupHelp({ connectionKey, name }) {
  if (!hasSetupHelp(connectionKey)) return null;
  const help = instructionsFor(connectionKey);
  return (
    <AdminHelpIcon label="Help">
      <h4>{help ? help.title : name}: setting up</h4>
      {help ? <ConnectionInstructions connectionKey={connectionKey} /> : <p>{NOT_BUILT}</p>}
      <p className="admin-muted">Providers change their screens; if a step no longer matches, tell Tera.</p>
      <p className="admin-muted">Secrets are stored encrypted and never shown again; a blank box keeps the saved value.</p>
    </AdminHelpIcon>
  );
}
