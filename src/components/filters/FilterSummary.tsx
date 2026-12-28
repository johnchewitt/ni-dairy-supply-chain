import { formatCount } from '../../data/format';
import { useDataStore } from '../../state/dataStore';
import { useFilterStore } from '../../state/filterStore';
import { isFiltered } from '../../state/selectors';
import { useUiStore } from '../../state/uiStore';
import { useFilteredFarms } from '../../state/useFilteredFarms';
import { focusSoon } from '../scenario/focus';

/** Says what the filters leave, wherever the panels are, and gives the way back. */
export function FilterSummary() {
  const total = useDataStore((s) => s.data?.farms.length ?? 0);
  const filters = useFilterStore((s) => s.filters);
  const clearAll = useFilterStore((s) => s.clearAll);
  const show = useUiStore((s) => s.show);
  const setTab = useUiStore((s) => s.setInsightsTab);
  const count = useFilteredFarms().length;
  const on = total > 0 && isFiltered(filters);
  const supplier = filters.plant !== null || filters.processors.size > 0;
  const result = count ? `${formatCount(count)} of ${formatCount(total)} farms` : 'No farms match these filters';
  return (
    <>
      {on && (
        <div className="summary" data-testid="summary">
          <p>{result}{filters.plant && ` · ${filters.plant}`}</p>
          {supplier && count > 0 && <button type="button" onClick={() => { setTab('farms'); show('insights'); }}>View list</button>}
          <button type="button" onClick={() => { clearAll(); focusSoon('toggle-filters'); }}>Clear filters</button>
        </div>
      )}
      {/* Always present, so that screen readers hear each new result, the first one included. */}
      <p className="visually-hidden" aria-live="polite" aria-atomic="true">{on && result}</p>
    </>
  );
}
