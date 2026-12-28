import { useState } from 'react';
import { formatCount, formatKm, formatLitres } from '../../data/format';
import { useFilterStore } from '../../state/filterStore';
import { listFarms, selectKpis, SORTS, type SortId } from '../../state/selectors';
import { useUiStore } from '../../state/uiStore';
import { useFilteredFarms } from '../../state/useFilteredFarms';
import { EmptyState } from '../common/States';
import { focusToggle } from '../nav/focusToggle';

const PAGE = 50;

/** The farms behind a chosen processor or collection site. */
export function SupplierList() {
  const filters = useFilterStore((s) => s.filters);
  const focusFarm = useUiStore((s) => s.focusFarm);
  const narrow = useUiStore((s) => s.narrow);
  const farms = useFilteredFarms();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortId>('id');
  const [limit, setLimit] = useState(PAGE);
  if (filters.plant === null && !filters.processors.size) {
    return <EmptyState title="Supplying farms">Choose a processor or collection site in Filters, or click a site on the map, to list its farms.</EmptyState>;
  }
  if (!farms.length) return <EmptyState title="No farms match">Change or clear the filters to see farms here.</EmptyState>;
  const totals = selectKpis(farms);
  const found = listFarms(farms, search, sort);
  return (
    <section className="suppliers" aria-label="Supplying farms">
      <h3>Supplying farms <span className="badge">SYNTHETIC</span></h3>
      <p className="suppliers__note">Links between farms and sites are modelled, not real supply relationships.</p>
      <p className="suppliers__totals" data-testid="supplier-totals">
        {formatCount(totals.farms)} farms · {formatCount(totals.cows)} cows · {formatLitres(totals.litres)}
      </p>
      <label className="field">
        <span>Search by farm ID or district</span>
        <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(PAGE); }} />
      </label>
      <label className="field">
        <span>Sort by</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as SortId)}>
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
      {!found.length && <p role="status">No farm matches “{search}”.</p>}
      <ul data-testid="supplier-rows">
        {found.slice(0, limit).map((f) => (
          <li key={f.id}>
            <button type="button" onClick={() => { focusFarm(f.id); if (narrow) focusToggle('insights'); }}>
              <span><b>{f.id}</b> {f.lgd}</span>
              <span>{formatCount(f.herd)} cows · {formatLitres(f.litres)} · {f.km === null ? 'no site' : formatKm(f.km)}</span>
            </button>
          </li>
        ))}
      </ul>
      {found.length > limit && (
        <calcite-button appearance="outline" width="full" onClick={() => setLimit(limit + PAGE)}>
          Show more ({formatCount(found.length - limit)} left)
        </calcite-button>
      )}
    </section>
  );
}
