import { lazy, Suspense } from 'react';
import { useMediaQuery } from '../../app/useMediaQuery';
import { formatCount, formatLitres, formatLitresDaily, formatPct } from '../../data/format';
import type { Dataset } from '../../data/loadFarms';
import type { Impact } from '../../scenario/engine';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { LoadingState } from '../common/States';
import { ImpactTable } from './ImpactTable';

// The charting library is shared with the other charts and loads only when needed.
const ImpactChart = lazy(() => import('./ImpactChart').then((m) => ({ default: m.ImpactChart })));

function Assumption({ impact }: { impact: Impact }) {
  if (impact.kind === 'outage') return <p className="charts__note">Assumes each farm supplies its processor’s nearest site and none of this milk can go elsewhere. Real collection is not that simple, so read this as an illustration. Milk output is usually higher in late spring than this average.</p>;
  if (impact.kind === 'flood') return <p className="charts__note">Farms within about 6 km of a rough line along the river, shaded on the map. This is not a flood map. A flood would stop collection for days rather than a year, so the daily figure is the more useful one.</p>;
  return (
    <p className="charts__note">
      This milk is not lost. A restricted herd can still sell pasteurised milk, except from cows that react to the TB test (
      <a href="https://www.daera-ni.gov.uk/articles/tb-dairy-herds" target="_blank" rel="noreferrer">DAERA</a>). At the area’s published rate for all cattle herds, about {formatCount(Math.round(impact.expectedBreakdowns ?? 0))} of these farms would have a new TB breakdown in a year. Vet areas are approximate: each farm is put with its nearest vet office, not a mapped boundary.
    </p>
  );
}

export function ImpactReadout({ impact, data, name, filtered }: { impact: Impact; data: Dataset; name: string; filtered: boolean }) {
  const animate = !useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <section className="impact" aria-label="Scenario result" data-testid="impact">
      <p className="impact__name">{name}</p>
      <p className="impact__figure">
        <strong data-testid="impact-litres">{formatLitres(impact.litres)}</strong>
        <span>a year {impact.kind === 'tb' ? 'from this area' : 'at risk'}</span>
        <span data-testid="impact-daily">About {formatLitresDaily(impact.litresPerDay)} a day on average</span>
      </p>
      <dl className="impact__facts">
        <dt>Share of all milk</dt>
        <dd data-testid="impact-pct-all">{formatPct(impact.pctOfAll)}</dd>
        {filtered && (
          <>
            <dt>Share of milk shown</dt>
            <dd data-testid="impact-pct-shown">{formatPct(impact.pctOfShown)}</dd>
          </>
        )}
        <dt>Farms</dt>
        <dd data-testid="impact-farms">{formatCount(impact.count)}</dd>
        <dt>Cows</dt>
        <dd>{formatCount(impact.cows)}</dd>
      </dl>
      <Assumption impact={impact} />
      {impact.count > 0 && (
        <>
          <h3>By processor <span className="badge">SYNTHETIC</span></h3>
          <ErrorBoundary label="The impact chart" onRetry={() => window.location.reload()}>
            <Suspense fallback={<LoadingState label="Loading the chart" />}>
              <ImpactChart rows={impact.byProcessor} processors={data.processors} animate={animate} />
            </Suspense>
          </ErrorBoundary>
          <ImpactTable rows={impact.byProcessor} processors={data.processors} />
        </>
      )}
    </section>
  );
}
