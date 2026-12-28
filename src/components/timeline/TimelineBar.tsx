import { lazy, Suspense, useMemo, useState } from 'react';
import { useMediaQuery } from '../../app/useMediaQuery';
import { milkSeriesSchema, type MilkSeries } from '../../data/schema';
import { formatMonth, formatPpl, latestMonth, monthPoints } from '../../data/series';
import { useDataFile } from '../../data/useDataFile';
import { useUiStore } from '../../state/uiStore';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { ErrorState, LoadingState } from '../common/States';

// The charting code is large, so it downloads only when the chart is on screen.
const TimelineCharts = lazy(() => import('./TimelineCharts').then((m) => ({ default: m.TimelineCharts })));

export function TimelineBar() {
  const open = useUiStore((s) => s.open.timeline);
  return open ? <Timeline /> : null;
}

const change = (value: number, unit: string, places: number) =>
  `${value < 0 ? 'down' : 'up'} ${Math.abs(value).toFixed(places)}${unit}`;

function Latest({ series }: { series: MilkSeries }) {
  const now = latestMonth(monthPoints(series));
  return (
    <p className="timeline__latest" data-testid="timeline-latest">
      <b>{formatMonth(now.month)}:</b> <span>{formatPpl(now.price)} a litre, {change(now.priceChange, 'p', 2)} on a year</span>{' '}
      <span>{now.production.toFixed(1)}m litres, {change(now.productionChangePct, '%', 1)}</span>
    </p>
  );
}

const RANGES = [{ years: 2, label: '2 years' }, { years: 5, label: '5 years' }, { years: null, label: 'Since 2000' }];

/** Northern Ireland's real milk price and volume, month by month. */
function Timeline() {
  const [file, retry] = useDataFile('milk_series.json', milkSeriesSchema, 'milk price data');
  const openDialog = useUiStore((s) => s.openDialog);
  // Phones and short screens start with the latest figures only, so the map keeps its room.
  const compact = useMediaQuery('(max-width: 899px), (max-height: 759px)');
  const [asked, setAsked] = useState<boolean | null>(null);
  const [years, setYears] = useState<number | null>(5);
  const charted = asked ?? !compact;
  const points = useMemo(() => {
    if (file.status !== 'ready') return [];
    const all = monthPoints(file.data);
    return years === null ? all : all.slice(-(years * 12 + 1));
  }, [file, years]);
  return (
    <footer className="timeline" aria-label="Timeline" data-charted={charted}>
      <div className="timeline__head">
        <h2>NI milk price and production <span className="kind" data-kind="Published">Real DAERA figures</span></h2>
        {file.status === 'ready' && <Latest series={file.data} />}
        {file.status === 'loading' && <p className="timeline__latest" role="status">Loading milk price data</p>}
        <div className="timeline__controls">
          {charted && (
            <div role="group" aria-label="Years shown" className="timeline__ranges">
              {RANGES.map((r) => (
                <button key={r.label} type="button" aria-pressed={years === r.years} onClick={() => setYears(r.years)}>{r.label}</button>
              ))}
            </div>
          )}
          <button type="button" className="link-button" data-testid="calculator-open" aria-haspopup="dialog" onClick={() => openDialog('calculator')}>
            What does 1p a litre mean for me?
          </button>
          <button type="button" className="link-button" data-testid="timeline-chart-toggle" aria-expanded={charted} onClick={() => setAsked(!charted)}>
            {charted ? 'Hide chart' : 'Show chart'}
          </button>
        </div>
      </div>
      {file.status === 'error' && <ErrorState title="Milk price data unavailable" cause={file.error} onRetry={retry} />}
      {/* Holds its height from the start, so the map does not move when the figures arrive. */}
      {charted && file.status !== 'error' && (
        <div className="timeline__plot">
          {file.status === 'ready' && (
            <ErrorBoundary label="The timeline">
              <Suspense fallback={<LoadingState label="Loading the chart" />}>
                <TimelineCharts points={points} />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
      )}
    </footer>
  );
}
