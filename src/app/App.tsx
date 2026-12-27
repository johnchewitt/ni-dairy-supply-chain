import { useEffect, useState } from 'react';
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
import { MapContainer } from '../map/MapContainer';
import { NavRail } from '../components/nav/NavRail';
import { TimelineBar } from '../components/timeline/TimelineBar';
import { useFilteredFarms } from '../state/useFilteredFarms';
import { useResponsivePanels } from './useResponsivePanels';

export function App() {
  const [ready, setReady] = useState(false);
  useResponsivePanels();
  const loaded = useDataStore((s) => s.status === 'ready');
  const matching = useFilteredFarms().length;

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
        <section className="map-region" data-testid="map-region" aria-label="Map">
          <ErrorBoundary label="The map">
            <MapContainer />
          </ErrorBoundary>
        </section>
        <FilterPanel />
        <div className="stage__centre">
          <KpiCards />
          <FilterSummary />
          <Legend />
        </div>
        <InsightsPanel />
      </main>
      <TimelineBar />
    </div>
  );
}
