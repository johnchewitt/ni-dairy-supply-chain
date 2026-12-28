import { useMediaQuery } from '../../app/useMediaQuery';
import { formatCount } from '../../data/format';
import { useDataStore } from '../../state/dataStore';
import { countByProcessor } from '../../state/selectors';
import { useUiStore } from '../../state/uiStore';
import { useFilteredFarms } from '../../state/useFilteredFarms';
import { TbLegend } from './TbLegend';

/** What the farm colours mean in the view that is on. */
export function Legend() {
  const tb = useUiStore((s) => s.view === 'tb');
  return tb ? <TbLegend /> : <ProcessorLegend />;
}

/** Processor colours with the number of farms shown for each. Choosing a name highlights it. Folded away at first where space is short. */
function ProcessorLegend() {
  const processors = useDataStore((s) => s.data?.processors);
  const wide = useMediaQuery('(min-width: 1200px)');
  const farms = useFilteredFarms();
  const iso = useUiStore((s) => s.iso);
  const toggleIso = useUiStore((s) => s.toggleIso);
  const clearIso = useUiStore((s) => s.clearIso);
  if (!processors) return null;
  const counts = countByProcessor(farms, processors.length);
  return (
    <details className="legend" data-testid="legend" open={wide}>
      <summary>Processors</summary>
      <ul>
        {processors.map((p, i) => (
          <li key={p.name}>
            <button type="button" aria-pressed={iso === i} data-dim={iso !== null && iso !== i} onClick={() => toggleIso(i)}>
            <span className="swatch" style={{ background: `var(--series-${Math.min(i, 6)})` }} aria-hidden="true" />
            {p.name}
            <b>{formatCount(counts[i] ?? 0)}</b>
            </button>
          </li>
        ))}
      </ul>
      {iso !== null && <button type="button" className="link-button" onClick={clearIso}>Show all processors</button>}
    </details>
  );
}
