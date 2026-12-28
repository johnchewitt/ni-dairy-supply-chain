import { formatCount, formatLitres } from '../../../data/format';
import { useFilterStore } from '../../../state/filterStore';
import { selectKpis } from '../../../state/selectors';
import { useUiStore } from '../../../state/uiStore';
import type { Farm } from '../../../data/loadFarms';

interface Props { processor: number; name: string; farms: readonly Farm[] }

/** What is highlighted, its figures among the farms shown, and the ways on from there. */
export function HighlightNote({ processor, name, farms }: Props) {
  const clearIso = useUiStore((s) => s.clearIso);
  const showMap = useUiStore((s) => s.showMap);
  const setTab = useUiStore((s) => s.setInsightsTab);
  const narrow = useUiStore((s) => s.narrow);
  const chosen = useFilterStore((s) => s.filters.processors);
  const onlyProcessor = useFilterStore((s) => s.onlyProcessor);
  const totals = selectKpis(farms);
  // A chosen site already belongs to one processor, so there is nothing more to narrow.
  const plant = useFilterStore((s) => s.filters.plant);
  const alreadyOnly = plant !== null || (chosen.size === 1 && chosen.has(processor));
  const listThem = () => {
    onlyProcessor(processor);
    clearIso();
    setTab('farms');
  };
  return (
    <div className="charts__iso" data-testid="iso-note" role="status">
      <p>Highlighting <b>{name}</b></p>
      <p className="charts__figures">{formatCount(totals.farms)} farms · {formatCount(totals.cows)} cows · {formatLitres(totals.litres)}</p>
      <button type="button" className="link-button" onClick={clearIso}>Show all</button>
      {farms.length > 0 && !alreadyOnly && <button type="button" className="link-button" onClick={listThem}>Show only these farms</button>}
      {narrow && <button type="button" className="link-button" onClick={showMap}>View map</button>}
    </div>
  );
}
