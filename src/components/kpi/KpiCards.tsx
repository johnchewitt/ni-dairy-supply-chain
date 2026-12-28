import { formatCount, formatLitresShort, formatPct } from '../../data/format';
import { riskLabel } from '../../scenario/engine';
import { useDataStore } from '../../state/dataStore';
import { selectKpis } from '../../state/selectors';
import { useFilteredFarms } from '../../state/useFilteredFarms';
import { useImpact } from '../../state/useImpact';
import { useAnimatedNumber } from './useAnimatedNumber';

function Figure({ value, format }: { value: number; format: (n: number) => string }) {
  return <strong>{format(Math.round(useAnimatedNumber(value)))}</strong>;
}

export function KpiCards() {
  const status = useDataStore((s) => s.status);
  const kpis = selectKpis(useFilteredFarms());
  const impact = useImpact();
  const cards = [
    { id: 'farms', label: 'Farms', value: kpis.farms, format: formatCount },
    { id: 'cows', label: 'Cows', value: kpis.cows, format: formatCount },
    { id: 'litres', label: 'Litres a year', value: kpis.litres, format: formatLitresShort },
  ];
  return (
    <ul className="kpis" aria-label="Key figures for the farms shown (synthetic)" aria-busy={status === 'loading'} tabIndex={0}>
      {cards.map((card) => (
        <li key={card.id} className="kpi" data-testid={`kpi-${card.id}`}>
          <span>{card.label}</span>
          {status === 'loading' ? <div className="skeleton" aria-hidden="true" /> : status === 'error' ? <strong>—</strong> : <Figure value={card.value} format={card.format} />}
        </li>
      ))}
      <li className="kpi" data-testid="kpi-risk" data-active={impact !== null}>
        <span>{impact ? riskLabel(impact.kind) : 'At risk'}</span>
        <strong>{impact ? formatPct(impact.pctOfShown) : '—'}</strong>
        <small>{impact ? 'of milk shown' : 'No scenario chosen'}</small>
      </li>
    </ul>
  );
}
