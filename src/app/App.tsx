import { lazy, Suspense, useEffect, useState } from 'react';
import { useDataStore } from '../state/dataStore';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { LoadingState } from '../components/common/States';
import { FilterPanel } from '../components/filters/FilterPanel';
import { FilterSummary } from '../components/filters/FilterSummary';
import { Legend } from '../components/legend/Legend';
import { Brand } from '../components/header/Brand';
import { Caveat } from '../components/header/Caveat';
import { Header } from '../components/header/Header';
import { InsightsPanel } from '../components/insights/InsightsPanel';
import { KpiCards } from '../components/kpi/KpiCards';
import { NavRail } from '../components/nav/NavRail';
import { ScenarioSummary } from '../components/scenario/ScenarioSummary';
import { TimelineBar } from '../components/timeline/TimelineBar';
import { useUiStore } from '../state/uiStore';
import { useFilteredFarms } from '../state/useFilteredFarms';
import { useResponsivePanels } from './useResponsivePanels';

// The mapping library is most of the download, so the figures and filters do not wait for it.
const MapContainer = lazy(() => import('../map/MapContainer').then((m) => ({ default: m.MapContainer })));
// About and Data are read now and then, so their code waits until asked for.
const InfoDialog = lazy(() => import('../components/info/InfoDialog').then((m) => ({ default: m.InfoDialog })));
const reload = () => window.location.reload();

export function App() {
  const [ready, setReady] = useState(false);
  useResponsivePanels();
  const loaded = useDataStore((s) => s.status === 'ready');
  const matching = useFilteredFarms().length;
  const dialog = useUiStore((s) => s.dialog);
  // A panel over the map on a phone: nothing behind it can be tabbed to or read out.
  const covered = useUiStore((s) => s.narrow && (s.open.filters || s.open.insights));

  useEffect(() => {
    void useDataStore.getState().load();
    void document.fonts.ready.finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="splash">
        <Brand />
        <LoadingState label="Loading the demonstrator" />
      </div>
    );
  }

  return (
    <div className="app" data-empty={loaded && matching === 0}>
      <Header />
      <Caveat />
      <NavRail />
      <main className="stage">
        <section className="map-region" data-testid="map-region" aria-label="Map" inert={covered}>
          <ErrorBoundary label="The map" onRetry={reload}>
            <Suspense fallback={<div className="map-overlay"><LoadingState label="Loading the map" /></div>}>
              <MapContainer />
            </Suspense>
          </ErrorBoundary>
        </section>
        <FilterPanel />
        <div className="stage__centre" inert={covered}>
          <KpiCards />
          <FilterSummary />
          <ScenarioSummary />
          <Legend />
        </div>
        <InsightsPanel />
      </main>
      <TimelineBar />
      {dialog && (
        <ErrorBoundary label={{ about: 'About', data: 'Data', calculator: 'The calculator' }[dialog]} onRetry={reload}>
          <Suspense fallback={null}>
            <InfoDialog name={dialog} />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
