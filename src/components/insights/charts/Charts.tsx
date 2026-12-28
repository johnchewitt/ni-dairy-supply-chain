import { useMemo } from 'react';
import { useMediaQuery } from '../../../app/useMediaQuery';
import { formatCount, formatLitres } from '../../../data/format';
import { seriesColour } from '../../../map/theme';
import { useDataStore } from '../../../state/dataStore';
import { useFilterStore } from '../../../state/filterStore';
import { HERD_FLOOR, herdHistogram, herdStats, isolatedFarms, processorShares, selectKpis } from '../../../state/selectors';
import { useUiStore } from '../../../state/uiStore';
import { useFilteredFarms } from '../../../state/useFilteredFarms';
import { EmptyState, LoadingState } from '../../common/States';
import { HerdTable, ShareTable } from './ChartTables';
import { HerdChart } from './HerdChart';
import { HighlightNote } from './HighlightNote';
import { ShareChart } from './ShareChart';

export function Charts() {
  const { status, data } = useDataStore();
  const farms = useFilteredFarms();
  const iso = useUiStore((s) => s.iso);
  const clearIso = useUiStore((s) => s.clearIso);
  const clearAll = useFilterStore((s) => s.clearAll);
  const animate = !useMediaQuery('(prefers-reduced-motion: reduce)');
  const shares = useMemo(() => processorShares(farms, data?.processors.length ?? 0), [farms, data]);
  const herdFarms = useMemo(() => isolatedFarms(farms, iso), [farms, iso]);
  const bins = useMemo(() => herdHistogram(herdFarms), [herdFarms]);
  const stats = useMemo(() => herdStats(herdFarms), [herdFarms]);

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
      {iso !== null && name && <HighlightNote processor={iso} name={name} farms={herdFarms} />}
      <section aria-label="Share of milk by processor">
        <h3>Share of milk by processor <span className="badge">SYNTHETIC</span></h3>
        <ShareChart shares={shares} processors={data.processors} animate={animate} />
        <p className="charts__note" data-testid="share-basis">Share of {formatLitres(selectKpis(farms).litres)} from the {formatCount(farms.length)} farms shown. Shares are invented. Choose a bar, or a name in the map key, to highlight it.</p>
        <ShareTable shares={shares} processors={data.processors} />
      </section>
      <section aria-label="Farms by herd size">
        <h3>Farms by herd size <span className="badge">SYNTHETIC</span></h3>
        {herdFarms.length ? (
          <>
            <p className="charts__sub" data-testid="herd-sub">{name ?? 'All processors'} · {formatCount(herdFarms.length)} farms</p>
            <p className="charts__stats" data-testid="herd-stats">Median {formatCount(stats.median)} cows · mean {formatCount(Math.round(stats.mean))}</p>
            <HerdChart bins={bins} colour={iso === null ? null : seriesColour(iso)} animate={animate} />
            <p className="charts__note">
              Steps of 25 cows, each named by where it starts. Invented herds start at {HERD_FLOOR} cows
              {stats.atFloor > 0 && `, and ${formatCount(stats.atFloor)} of these farms sit at exactly ${HERD_FLOOR}`}.
            </p>
            <HerdTable bins={bins} />
          </>
        ) : (
          <EmptyState title="No farms to chart">{name} supplies none of the farms shown. <button type="button" className="link-button" onClick={clearIso}>Show all</button></EmptyState>
        )}
      </section>
    </div>
  );
}
