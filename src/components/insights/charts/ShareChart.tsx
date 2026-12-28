import { format } from 'echarts/core';
import { useCallback, useMemo } from 'react';
import { formatCount, formatLitres, formatPct } from '../../../data/format';
import type { Processor } from '../../../data/schema';
import { seriesColour, token } from '../../../map/theme';
import type { processorShares } from '../../../state/selectors';
import { useUiStore } from '../../../state/uiStore';
import { useEChart, type ChartOption } from './useEChart';

interface Props { shares: ReturnType<typeof processorShares>; processors: readonly Processor[]; animate: boolean }

export function ShareChart({ shares, processors, animate }: Props) {
  const iso = useUiStore((s) => s.iso);
  const toggleIso = useUiStore((s) => s.toggleIso);
  const names = useMemo(() => shares.map((s) => processors[s.index]!.name), [shares, processors]);
  const option = useMemo<ChartOption>(() => ({
    animation: animate,
    animationDurationUpdate: 180,
    grid: { left: 2, right: 44, top: 2, bottom: 2, containLabel: true },
    tooltip: {
      confine: true,
      formatter: (p) => {
        const row = shares[Array.isArray(p) ? 0 : p.dataIndex]!;
        return `${format.encodeHTML(processors[row.index]!.name)}<br>${formatPct(row.pct)} of the milk<br>${formatLitres(row.litres)} · ${formatCount(row.farms)} farms`;
      },
    },
    xAxis: { type: 'value', show: false },
    yAxis: { type: 'category', inverse: true, data: names, axisLine: { show: false }, triggerEvent: false },
    series: [{
      type: 'bar',
      barWidth: 12,
      cursor: 'pointer',
      data: shares.map((s) => {
        const faded = iso !== null && iso !== s.index;
        return {
          value: s.litres,
          itemStyle: { color: seriesColour(s.index), opacity: faded ? 0.25 : 1, borderRadius: [0, 4, 4, 0] },
          // Faded bars keep readable figures.
          label: { opacity: 1, color: token(faded ? '--text-2' : '--text-1') },
        };
      }),
      label: { show: true, position: 'right', color: token('--text-1'), fontFamily: token('--font-mono'), fontSize: 11, formatter: (p) => formatPct(shares[p.dataIndex]!.pct) },
    }],
  }), [shares, processors, names, iso, animate]);
  const pick = useCallback((i: number) => { const row = shares[i]; if (row) toggleIso(row.index); }, [shares, toggleIso]);
  const ref = useEChart(option, pick);
  const summary = shares.map((s, i) => `${names[i]} ${formatPct(s.pct)}`).join(', ');
  return <div ref={ref} className="chart" data-testid="share-chart" role="img" aria-label={`Share of milk by processor: ${summary}`} style={{ height: shares.length * 26 + 8 }} />;
}
