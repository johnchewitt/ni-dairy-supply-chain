import { useMemo } from 'react';
import { formatMonth, formatPpl, type MonthPoint } from '../../data/series';
import { token } from '../../map/theme';
import { useEChart, type ChartOption } from '../insights/charts/useEChart';

/** Both figures for the month under the pointer, whichever chart it is on. */
function describe(p: MonthPoint) {
  return `<b>${formatMonth(p.month)}</b><br>Price: ${formatPpl(p.price)} a litre${p.priceProvisional ? ' (provisional)' : ''}<br>Raw milk: ${p.production.toFixed(1)}m litres${p.productionProvisional ? ' (provisional)' : ''}`;
}

interface Props { points: MonthPoint[] }

function options(points: MonthPoint[], key: 'price' | 'production'): ChartOption {
  const price = key === 'price';
  const firstProvisional = points.findIndex((p) => p.priceProvisional);
  return {
    animation: false,
    // Fixed margins keep the months of the two charts in line.
    grid: { left: 40, right: 10, top: 6, bottom: price ? 2 : 18 },
    tooltip: {
      trigger: 'axis',
      appendTo: () => document.body,
      axisPointer: { type: 'line', lineStyle: { color: token('--text-2') } },
      formatter: (p) => describe(points[(Array.isArray(p) ? p[0]! : p).dataIndex]!),
    },
    xAxis: {
      type: 'category', boundaryGap: false, data: points.map((p) => p.month), axisLabel: {
        show: !price, hideOverlap: true,
        // Januaries only, named by their year.
        interval: (i: number) => points[i]!.month.endsWith('-01') && (points.length <= 61 || Number(points[i]!.month.slice(0, 4)) % 5 === 0),
        formatter: (month: string) => month.slice(0, 4),
      },
    },
    yAxis: { type: 'value', scale: true, splitNumber: 2, axisLabel: { showMinLabel: true, showMaxLabel: true, hideOverlap: true } },
    series: [{
      type: 'line', showSymbol: false, data: points.map((p) => p[key]), lineStyle: { width: 1.5 },
      color: token(price ? '--emerald-400' : '--cyan-400'),
      ...(price && firstProvisional >= 0
        ? { markArea: { silent: true, itemStyle: { color: token('--hairline') }, label: { color: token('--text-2'), fontSize: 9, position: 'insideTop' as const }, data: [[{ name: 'provisional', xAxis: firstProvisional }, { xAxis: points.length - 1 }]] } }
        : {}),
    }],
  };
}

function Chart({ points, figure, label }: Props & { figure: 'price' | 'production'; label: string }) {
  const option = useMemo(() => options(points, figure), [points, figure]);
  const ref = useEChart(option);
  const values = points.map((p) => p[figure]);
  const unit = figure === 'price' ? 'pence a litre' : 'million litres';
  return (
    <div className="timeline__row">
      <span aria-hidden="true">{label}</span>
      <div ref={ref} className={`chart timeline__chart timeline__chart--${figure}`} data-testid={`timeline-${figure}`} role="img"
        aria-label={`${figure === 'price' ? 'Milk price' : 'Raw milk production'} by month, ${formatMonth(points[0]!.month)} to ${formatMonth(points.at(-1)!.month)}: from ${Math.min(...values).toFixed(1)} to ${Math.max(...values).toFixed(1)} ${unit}. The Data button gives the figures as tables.`} />
    </div>
  );
}

/** Two charts on one time line, each with its own scale: price and volume are never put on two axes of one. */
export function TimelineCharts({ points }: Props) {
  return (
    <div className="timeline__charts">
      <Chart points={points} figure="price" label="Pence a litre" />
      <Chart points={points} figure="production" label="Million litres" />
    </div>
  );
}
