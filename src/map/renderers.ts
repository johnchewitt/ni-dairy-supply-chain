import ClassBreaksRenderer from '@arcgis/core/renderers/ClassBreaksRenderer.js';
import UniqueValueRenderer from '@arcgis/core/renderers/UniqueValueRenderer.js';
import type { Processor } from '../data/schema';
import { TB_BREAKS, TB_LABELS } from '../data/tb';
import { seriesColour, token } from './theme';

const marker = (color: string) => ({ type: 'simple-marker' as const, color, size: 4, outline: { color: token('--halo'), width: 0.8 } });
// Bigger markers give more milk, in both views.
const bySize = () => [{ type: 'size' as const, field: 'litres', stops: [{ value: 100000, size: 3 }, { value: 1000000, size: 5 }, { value: 4000000, size: 10 }] }];

/** Supply chain view: each farm in its processor's colour. */
export function chainRenderer(processors: readonly Processor[]) {
  return new UniqueValueRenderer({
    field: 'proc',
    uniqueValueInfos: processors.map((p, i) => ({ value: i, label: p.name, symbol: marker(seriesColour(i)) })),
    visualVariables: bySize(),
  });
}

/** TB view: each farm in the class of its vet area's rate. */
export function tbRenderer() {
  const limits = [0, ...TB_BREAKS, 100];
  return new ClassBreaksRenderer({
    field: 'tb',
    classBreakInfos: TB_LABELS.map((label, i) => ({ minValue: limits[i]!, maxValue: limits[i + 1]!, label, symbol: marker(token(`--tb-${i}`)) })),
    visualVariables: bySize(),
  });
}
