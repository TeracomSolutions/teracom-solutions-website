'use client';

import AdminHelpIcon from '@/components/AdminHelpIcon';
import ConnectionInstructions from '@/components/ConnectionInstructions';
import { BRAND, rebrandText } from '@/lib/brand';
import { instructionsFor } from '@/lib/connectionInstructions';

// The Help button on each network's card under Connections > Social. The steps and the network's own pages
// they come from are in lib/connectionInstructions.js.
export const SOCIAL_NETWORKS = ['linkedin', 'facebook', 'instagram', 'x', 'snapchat', 'youtube'];

export default function SocialSetupHelp({ network }) {
  const help = instructionsFor(network);
  if (!SOCIAL_NETWORKS.includes(network) || !help) return null;
  return (
    <AdminHelpIcon label="Help">
      <h4>{rebrandText(help.title, BRAND)}</h4>
      <ConnectionInstructions connectionKey={network} />
      <h4>Where this lives</h4>
      <p>Connections &gt; Social. Secrets are stored encrypted and never shown again; a blank box keeps the saved value.</p>
    </AdminHelpIcon>
  );
}
