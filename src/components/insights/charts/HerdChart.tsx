import { useMemo } from 'react';
import { formatCount } from '../../../data/format';
import { token } from '../../../map/theme';
import type { herdHistogram } from '../../../state/selectors';
import { useEChart, type ChartOption } from './useEChart';

interface Props { bins: ReturnType<typeof herdHistogram>; colour: string | null; animate: boolean }

export function HerdChart({ bins, colour, animate }: Props) {
  const option = useMemo<ChartOption>(() => ({
    animation: animate,
    animationDurationUpdate: 180,
    grid: { left: 2, right: 6, top: 26, bottom: 20, containLabel: true },
    tooltip: {
      confine: true,
      formatter: (p) => {
        const bin = bins[Array.isArray(p) ? 0 : p.dataIndex]!;
        return `${bin.label} cows<br>${formatCount(bin.farms)} ${bin.farms === 1 ? 'farm' : 'farms'}`;
      },
    },
    // Each bar is named by where its step starts; the tooltip gives the whole range.
    xAxis: { type: 'category', name: 'Cows per herd', nameLocation: 'middle', nameGap: 24, data: bins.map((b, i) => (i === bins.length - 1 ? b.label : String(b.from))), axisLabel: { interval: 1 } },
    yAxis: { type: 'value', name: 'Farms', minInterval: 1, axisLabel: { formatter: (v: number) => formatCount(v) } },
    series: [{ type: 'bar', barCategoryGap: '12%', data: bins.map((b) => b.farms), itemStyle: { color: colour ?? token('--cyan-200'), borderRadius: [3, 3, 0, 0] } }],
  }), [bins, colour, animate]);
  const ref = useEChart(option);
  const busiest = bins.reduce((a, b) => (b.farms > a.farms ? b : a));
  return <div ref={ref} className="chart chart--herd" data-testid="herd-chart" role="img" aria-label={`Farms by herd size. Most common: ${busiest.label} cows, ${formatCount(busiest.farms)} farms.`} />;
}
