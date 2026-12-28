import { token } from '../map/theme';

/** One chart theme for the whole app, built from the same tokens as everything else. */
export function echartsTheme() {
  const text = token('--text-2');
  const line = token('--hairline');
  const font = token('--font-mono');
  const axis = { axisLine: { lineStyle: { color: line } }, axisTick: { show: false }, axisLabel: { color: text, fontFamily: font, fontSize: 10 }, splitLine: { lineStyle: { color: line } } };
  return {
    backgroundColor: 'transparent',
    textStyle: { fontFamily: token('--font-body'), color: token('--text-1') },
    categoryAxis: { ...axis, splitLine: { show: false } },
    valueAxis: { ...axis, axisLine: { show: false } },
    tooltip: { backgroundColor: token('--bg-raised'), borderColor: line, textStyle: { color: token('--text-1'), fontSize: 12 } },
  };
}
