import { useMemo } from 'react';
import { useDataStore } from '../../state/dataStore';
import { useFilterStore } from '../../state/filterStore';
import { distinct, HERD_BANDS, isFiltered, type HerdBandId } from '../../state/selectors';
import { EmptyState, LoadingState } from '../common/States';
import { Panel } from '../common/Panel';
import { CheckGroup } from './CheckGroup';

export function FilterPanel() {
  return (
    <Panel name="filters" title="Filters">
      <Controls />
    </Panel>
  );
}

const named = (names: string[]) => names.map((name) => ({ value: name, label: name }));

function Controls() {
  const { status, data } = useDataStore();
  const { filters, toggleProcessor, toggleLgd, toggleDvo, setHerdBand, setPlant, clearAll } = useFilterStore();
  const lgds = useMemo(() => named(distinct(data?.farms ?? [], 'lgd')), [data]);
  const dvos = useMemo(() => named(distinct(data?.farms ?? [], 'dvo')), [data]);
  if (status === 'loading') return <LoadingState label="Loading filters" />;
  if (!data) return <EmptyState title="No filters">The farm data did not load. Use Retry on the map.</EmptyState>;
  const processors = data.processors.map((p, i) => ({ value: String(i), label: p.name }));
  return (
    <div className="filters">
      <CheckGroup title="Processor" startOpen options={processors} selected={new Set([...filters.processors].map(String))} onToggle={(v) => toggleProcessor(Number(v))} />
      <label className="field">
        <span>Collection site</span>
        <calcite-select label="Collection site" data-testid="site-select" oncalciteSelectChange={(e) => setPlant((e.target as HTMLCalciteSelectElement).selectedOption.value || null)}>
          <calcite-option value="" selected={filters.plant === null}>All sites</calcite-option>
          {data.processors.filter((p) => p.sites.length).map((p) => (
            <calcite-option-group key={p.name} label={p.name}>
              {p.sites.map((s) => (
                <calcite-option key={s.name} value={s.name} selected={filters.plant === s.name}>{s.name}</calcite-option>
              ))}
            </calcite-option-group>
          ))}
        </calcite-select>
      </label>
      <label className="field">
        <span>Herd size</span>
        <calcite-select label="Herd size" data-testid="herd-select" oncalciteSelectChange={(e) => setHerdBand(((e.target as HTMLCalciteSelectElement).selectedOption.value || null) as HerdBandId | null)}>
          <calcite-option value="" selected={filters.herdBand === null}>All herd sizes</calcite-option>
          {HERD_BANDS.map((b) => (
            <calcite-option key={b.id} value={b.id} selected={filters.herdBand === b.id}>{b.label}</calcite-option>
          ))}
        </calcite-select>
      </label>
      <CheckGroup title="Council district" options={lgds} selected={filters.lgds} onToggle={toggleLgd} />
      <CheckGroup title="DVO area (veterinary office)" options={dvos} selected={filters.dvos} onToggle={toggleDvo} />
      <calcite-button appearance="outline" width="full" data-testid="clear-all" disabled={!isFiltered(filters)} onClick={clearAll}>Clear all</calcite-button>
    </div>
  );
}
