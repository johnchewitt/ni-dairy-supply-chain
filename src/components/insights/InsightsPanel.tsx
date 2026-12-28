import { lazy, Suspense, useEffect, useState } from 'react';
import { useFilterStore } from '../../state/filterStore';
import { useUiStore } from '../../state/uiStore';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { Panel } from '../common/Panel';
import { LoadingState } from '../common/States';
import { ScenarioPanel } from '../scenario/ScenarioPanel';
import { SupplierList } from '../suppliers/SupplierList';

// The charting library loads after the page, like the map.
const Charts = lazy(() => import('./charts/Charts').then((m) => ({ default: m.Charts })));
const TABS = [{ id: 'charts', label: 'Charts' }, { id: 'farms', label: 'Farm list' }, { id: 'scenario', label: 'Scenarios' }] as const;

export function InsightsPanel() {
  const tab = useUiStore((s) => s.insightsTab);
  const setTab = useUiStore((s) => s.setInsightsTab);
  const plant = useFilterStore((s) => s.filters.plant);
  // The charting code is only downloaded once the charts are first on screen: phones start with the panel closed.
  const visible = useUiStore((s) => s.open.insights) && tab === 'charts';
  const [seen, setSeen] = useState(visible);
  if (visible && !seen) setSeen(true);
  // Choosing a collection site is asking for its farms.
  useEffect(() => {
    if (plant !== null) setTab('farms');
  }, [plant, setTab]);
  return (
    <Panel name="insights" title="Insights">
      <div className="tabs" role="group" aria-label="Insights view">
        {TABS.map((t) => (
          <button key={t.id} id={`tab-${t.id}`} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {/* All stay mounted, so the list keeps its search and the charts their state. */}
      <div hidden={tab !== 'charts'}>
        <ErrorBoundary label="The charts" onRetry={() => window.location.reload()}>
          {seen && <Suspense fallback={<LoadingState label="Loading the charts" />}><Charts /></Suspense>}
        </ErrorBoundary>
      </div>
      <div hidden={tab !== 'farms'}><SupplierList /></div>
      {tab === 'scenario' && <ScenarioPanel />}
    </Panel>
  );
}
