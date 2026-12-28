import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, MarkAreaComponent, TooltipComponent } from 'echarts/components';
import { init, registerTheme, use as register, type ComposeOption, type ECharts } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import type { BarSeriesOption, LineSeriesOption } from 'echarts/charts';
import type { GridComponentOption, TooltipComponentOption } from 'echarts/components';
import { useEffect, useRef } from 'react';
import { echartsTheme } from '../../../theme/echartsTheme';

register([BarChart, LineChart, GridComponent, MarkAreaComponent, TooltipComponent, CanvasRenderer]);

export type ChartOption = ComposeOption<BarSeriesOption | LineSeriesOption | GridComponentOption | TooltipComponentOption>;
let themed = false;

/**
 * Draws `option` in the returned element. The chart is made the first time the element has a size
 * (a closed panel has none), follows its size, and is disposed of with the component.
 */
export function useEChart(option: ChartOption, onPick?: (dataIndex: number) => void) {
  const element = useRef<HTMLDivElement>(null);
  const chart = useRef<ECharts | null>(null);
  const latest = useRef(option);
  const pick = useRef(onPick);

  useEffect(() => {
    pick.current = onPick;
    latest.current = option;
    chart.current?.setOption(option);
  }, [option, onPick]);

  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const fit = () => {
      if (!node.clientWidth || !node.clientHeight) return;
      if (chart.current) return chart.current.resize();
      if (!themed) registerTheme('demonstrator', echartsTheme());
      themed = true;
      chart.current = init(node, 'demonstrator');
      chart.current.on('click', (e) => pick.current?.(e.dataIndex));
      chart.current.setOption(latest.current);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    fit();
    return () => {
      observer.disconnect();
      chart.current?.dispose();
      chart.current = null;
    };
  }, []);

  return element;
}
