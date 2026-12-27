import { useMediaQuery } from '../../app/useMediaQuery';
import { formatCount } from '../../data/format';
import { useDataStore } from '../../state/dataStore';
import { countByProcessor } from '../../state/selectors';
import { useFilteredFarms } from '../../state/useFilteredFarms';

/** Processor colours with the number of farms shown for each. Folded away at first where space is short. */
export function Legend() {
  const processors = useDataStore((s) => s.data?.processors);
  const wide = useMediaQuery('(min-width: 1200px)');
  const farms = useFilteredFarms();
  if (!processors) return null;
  const counts = countByProcessor(farms, processors.length);
  return (
    <details className="legend" data-testid="legend" open={wide}>
      <summary>Processors</summary>
      <ul>
        {processors.map((p, i) => (
          <li key={p.name}>
            <span className="swatch" style={{ background: `var(--series-${Math.min(i, 6)})` }} aria-hidden="true" />
            {p.name}
            <b>{formatCount(counts[i] ?? 0)}</b>
          </li>
        ))}
      </ul>
    </details>
  );
}
