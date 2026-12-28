import { format } from 'echarts/core';
import { useMemo } from 'react';
import { formatCount, formatLitres, formatPct } from '../../data/format';
import type { Processor } from '../../data/schema';
import { seriesColour, token } from '../../map/theme';
import type { ProcessorImpact } from '../../scenario/engine';
import { useEChart, type ChartOption } from '../insights/charts/useEChart';

interface Props { rows: readonly ProcessorImpact[]; processors: readonly Processor[]; animate: boolean }

/** Litres at risk for each processor, labelled with the part of that processor's milk it is. */
export function ImpactChart({ rows, processors, animate }: Props) {
  const names = useMemo(() => rows.map((r) => processors[r.index]!.name), [rows, processors]);
  const option = useMemo<ChartOption>(() => ({
    animation: animate,
    animationDurationUpdate: 180,
    grid: { left: 2, right: 76, top: 2, bottom: 2, containLabel: true },
    tooltip: {
      confine: true,
      formatter: (p) => {
        const row = rows[Array.isArray(p) ? 0 : p.dataIndex]!;
        return `${format.encodeHTML(processors[row.index]!.name)}<br>${formatLitres(row.litres)} · ${formatCount(row.farms)} ${row.farms === 1 ? 'farm' : 'farms'}<br>${formatPct(row.pctOfProcessor)} of its milk`;
      },
    },
    xAxis: { type: 'value', show: false },
    yAxis: { type: 'category', inverse: true, data: names, axisLine: { show: false } },
    series: [{
      type: 'bar',
      barWidth: 12,
      data: rows.map((r) => ({ value: r.litres, itemStyle: { color: seriesColour(r.index), borderRadius: [0, 4, 4, 0] } })),
      label: { show: true, position: 'right', color: token('--text-1'), fontFamily: token('--font-mono'), fontSize: 11, formatter: (p) => formatLitres(rows[p.dataIndex]!.litres).replace(' litres', '') },
    }],
  }), [rows, processors, names, animate]);
  const ref = useEChart(option);
  const summary = rows.map((r, i) => `${names[i]} ${formatLitres(r.litres)}`).join(', ');
  return <div ref={ref} className="chart" data-testid="impact-chart" role="img" aria-label={`Milk affected by processor: ${summary}`} style={{ height: rows.length * 26 + 8 }} />;
}
