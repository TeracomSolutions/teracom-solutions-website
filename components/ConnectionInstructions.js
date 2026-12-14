import { BRAND, rebrandText } from '@/lib/brand';
import { checkedLabel, instructionsFor } from '@/lib/connectionInstructions';

// The set-up steps of one connection, each followed by the provider pages they come from
// (lib/connectionInstructions.js). Used by the Edit form and by each card's Help button.
// Email sending has a second set for Microsoft 365 through Microsoft Graph (help.graph): part 'main' or
// 'graph' shows one set (the Edit form, by the chosen Method); 'all' (the Help button) shows both.
function StepSet({ set, listClass }) {
  return (
    <>
      <ol className={listClass || undefined}>
        {set.steps.map((step, i) => <li key={i}>{rebrandText(step, BRAND)}</li>)}
      </ol>
      {set.note ? <p className="admin-muted">{rebrandText(set.note, BRAND)}</p> : null}
      {set.sources.map((source) => (
        <p key={source.url} className="admin-muted connection-source">
          Source: <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> ({source.url}), checked {checkedLabel(source.checked)}
        </p>
      ))}
    </>
  );
}

export default function ConnectionInstructions({ connectionKey, listClass = '', part = 'all' }) {
  const help = instructionsFor(connectionKey);
  if (!help) return null;
  const graph = help.graph || null;
  if (part === 'graph' && graph) return <StepSet set={graph} listClass={listClass} />;
  if (part === 'main' || !graph) return <StepSet set={help} listClass={listClass} />;
  return (
    <>
      {help.label ? <h4>{help.label}</h4> : null}
      <StepSet set={help} listClass={listClass} />
      <h4>{graph.title}</h4>
      <StepSet set={graph} listClass={listClass} />
    </>
  );
}
