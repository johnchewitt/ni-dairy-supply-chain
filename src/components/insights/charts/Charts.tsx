import { useMemo } from 'react';
import { useMediaQuery } from '../../../app/useMediaQuery';
import { formatCount } from '../../../data/format';
import { seriesColour } from '../../../map/theme';
import { useDataStore } from '../../../state/dataStore';
import { useFilterStore } from '../../../state/filterStore';
import { herdHistogram, isolatedFarms, processorShares } from '../../../state/selectors';
import { useUiStore } from '../../../state/uiStore';
import { useFilteredFarms } from '../../../state/useFilteredFarms';
import { EmptyState, LoadingState } from '../../common/States';
import { HerdChart } from './HerdChart';
import { ShareChart } from './ShareChart';

export function Charts() {
  const { status, data } = useDataStore();
  const farms = useFilteredFarms();
  const iso = useUiStore((s) => s.iso);
  const clearIso = useUiStore((s) => s.clearIso);
  const showMap = useUiStore((s) => s.showMap);
  const narrow = useUiStore((s) => s.narrow);
  const clearAll = useFilterStore((s) => s.clearAll);
  const animate = !useMediaQuery('(prefers-reduced-motion: reduce)');
  const shares = useMemo(() => processorShares(farms, data?.processors.length ?? 0), [farms, data]);
  const herdFarms = useMemo(() => isolatedFarms(farms, iso), [farms, iso]);
  const bins = useMemo(() => herdHistogram(herdFarms), [herdFarms]);

  if (status === 'loading') return <LoadingState label="Loading the charts" />;
  // The map area already reports the failure and offers Retry, so it is not reported twice.
  if (status === 'error' || !data) return <EmptyState title="No charts yet">They appear once the farm data has loaded.</EmptyState>;
  if (!farms.length) {
    return (
      <EmptyState title="No farms match these filters">
        <button type="button" className="link-button" onClick={clearAll}>Clear filters</button> to see the charts.
      </EmptyState>
    );
  }
  const name = iso === null ? null : data.processors[iso]!.name;
  return (
    <div className="charts">
      {name && (
        <p className="charts__iso" data-testid="iso-note" role="status">
          Highlighting <b>{name}</b>
          <button type="button" className="link-button" onClick={clearIso}>Show all</button>
          {narrow && <button type="button" className="link-button" onClick={showMap}>View map</button>}
        </p>
      )}
      <section aria-label="Share of milk by processor">
        <h3>Share of milk by processor <span className="badge">SYNTHETIC</span></h3>
        <ShareChart shares={shares} processors={data.processors} animate={animate} />
        <p className="charts__note">Invented shares of the farms shown. Choose a bar, or a name in the map key, to highlight it.</p>
      </section>
      <section aria-label="Farms by herd size">
        <h3>Farms by herd size <span className="badge">SYNTHETIC</span></h3>
        {herdFarms.length ? (
          <>
            <p className="charts__sub" data-testid="herd-sub">{name ?? 'All processors'} · {formatCount(herdFarms.length)} farms</p>
            <HerdChart bins={bins} colour={iso === null ? null : seriesColour(iso)} animate={animate} />
            <p className="charts__note">Cows per herd, from the start of each step of 25. Invented herds start at 30 cows.</p>
          </>
        ) : (
          <EmptyState title="No farms to chart">{name} supplies none of the farms shown. <button type="button" className="link-button" onClick={clearIso}>Show all</button></EmptyState>
        )}
      </section>
    </div>
  );
}
