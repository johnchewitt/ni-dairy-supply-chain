import { useMediaQuery } from '../../app/useMediaQuery';
import { formatCount } from '../../data/format';
import { TB_LABELS, tbClass } from '../../data/tb';
import { useDataStore } from '../../state/dataStore';
import { useUiStore } from '../../state/uiStore';
import { useFilteredFarms } from '../../state/useFilteredFarms';

/** The TB classes, the vet areas in each and how many of the farms shown fall there. */
export function TbLegend() {
  const assumptions = useDataStore((s) => s.data?.assumptions);
  const wide = useMediaQuery('(min-width: 1200px)');
  const farms = useFilteredFarms();
  const iso = useUiStore((s) => s.iso);
  const clearIso = useUiStore((s) => s.clearIso);
  if (!assumptions) return null;
  const areas = Object.entries(assumptions.tb_incidence_by_dvo).sort((a, b) => a[1].pct - b[1].pct);
  const counts = TB_LABELS.map(() => 0);
  for (const farm of farms) counts[tbClass(farm.tb)]!++;
  return (
    <details className="legend legend--tb" data-testid="tb-legend" open={wide}>
      <summary>TB herd incidence</summary>
      <ul>
        {TB_LABELS.map((label, i) => (
          <li key={label}>
            <span className="swatch" style={{ background: `var(--tb-${i})` }} aria-hidden="true" />
            <span>
              {label}
              <small>{areas.filter(([, v]) => tbClass(v.pct) === i).map(([name, v]) => (v.status === 'cited' ? name : `${name} (estimate)`)).join(', ')}</small>
            </span>
            <b>{formatCount(counts[i] ?? 0)}</b>
          </li>
        ))}
      </ul>
      <p data-testid="tb-note">Rates are vet-area figures, not farm results. DAERA, {assumptions.tb_period}. Numbers are synthetic farms shown.</p>
      {iso !== null && <button type="button" className="link-button" onClick={clearIso}>Show all processors</button>}
    </details>
  );
}
