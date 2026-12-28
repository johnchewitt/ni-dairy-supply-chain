import { useEffect, useRef } from 'react';
import { formatCount, formatLitresShort, formatPct, milkBase } from '../../data/format';
import { riskLabel } from '../../scenario/engine';
import { useDataStore } from '../../state/dataStore';
import { useFilterStore } from '../../state/filterStore';
import { isFiltered, selectKpis } from '../../state/selectors';
import { useUiStore } from '../../state/uiStore';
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
  const filtered = isFiltered(useFilterStore((s) => s.filters));
  // On a phone the cards scroll sideways, so the risk card leads while a scenario is on.
  const riskFirst = useUiStore((s) => s.narrow) && impact !== null;
  const strip = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (riskFirst && strip.current) strip.current.scrollLeft = 0;
  }, [riskFirst]);
  const cards = [
    { id: 'farms', label: 'Farms', value: kpis.farms, format: formatCount },
    { id: 'cows', label: 'Cows', value: kpis.cows, format: formatCount },
    { id: 'litres', label: 'Litres a year', value: kpis.litres, format: formatLitresShort },
  ];
  const riskCard = (
    <li key="risk" className="kpi" data-testid="kpi-risk" data-active={impact !== null}>
      <span>{impact ? riskLabel(impact.kind) : 'At risk'}</span>
      <strong>{impact ? formatPct(impact.pctOfShown) : '—'}</strong>
      <small>{impact ? `of ${milkBase(filtered)}` : 'No scenario chosen'}</small>
    </li>
  );
  return (
    <ul ref={strip} className="kpis" aria-label="Key figures for the farms shown (synthetic)" aria-busy={status === 'loading'} tabIndex={0}>
      {riskFirst && riskCard}
      {cards.map((card) => (
        <li key={card.id} className="kpi" data-testid={`kpi-${card.id}`}>
          <span>{card.label}</span>
          {status === 'loading' ? <div className="skeleton" aria-hidden="true" /> : status === 'error' ? <strong>—</strong> : <Figure value={card.value} format={card.format} />}
        </li>
      ))}
      {!riskFirst && riskCard}
    </ul>
  );
}
