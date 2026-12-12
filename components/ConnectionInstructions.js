import { BRAND, rebrandText } from '@/lib/brand';
import { checkedLabel, instructionsFor } from '@/lib/connectionInstructions';

// The set-up steps of one connection, each followed by the provider pages they come from
// (lib/connectionInstructions.js). Used by the Edit form and by each card's Help button.
export default function ConnectionInstructions({ connectionKey, listClass = '' }) {
  const help = instructionsFor(connectionKey);
  if (!help) return null;
  return (
    <>
      <ol className={listClass || undefined}>
        {help.steps.map((step, i) => <li key={i}>{rebrandText(step, BRAND)}</li>)}
      </ol>
      {help.note ? <p className="admin-muted">{rebrandText(help.note, BRAND)}</p> : null}
      {help.sources.map((source) => (
        <p key={source.url} className="admin-muted connection-source">
          Source: <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> ({source.url}), checked {checkedLabel(source.checked)}
        </p>
      ))}
    </>
  );
}
