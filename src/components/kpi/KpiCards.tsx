import { formatCount, formatLitresShort } from '../../data/format';
import { useDataStore } from '../../state/dataStore';
import { selectKpis } from '../../state/selectors';
import { useFilteredFarms } from '../../state/useFilteredFarms';
import { useAnimatedNumber } from './useAnimatedNumber';

function Figure({ value, format }: { value: number; format: (n: number) => string }) {
  return <strong>{format(Math.round(useAnimatedNumber(value)))}</strong>;
}

export function KpiCards() {
  const status = useDataStore((s) => s.status);
  const kpis = selectKpis(useFilteredFarms());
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
      <li className="kpi" data-testid="kpi-risk">
        <span>At risk</span>
        <strong>—</strong>
        <small>Scenarios: Stage 4</small>
      </li>
    </ul>
  );
}
