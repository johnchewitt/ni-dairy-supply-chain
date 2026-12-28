import type { FeatureReductionClusterProperties } from '@arcgis/core/layers/support/FeatureReductionCluster.js';
import type { Processor } from '../data/schema';
import { clusterPopup } from './popups';
import { seriesColour, token } from './theme';

/** Farms are grouped when zoomed further out than this, and drawn one by one from here inwards. */
export const UNGROUP_SCALE = 300_000;

/**
 * Each group is a ring split by processor, so grouping never hides who supplies whom.
 * The count in the middle needs Esri's font server, like the site names.
 * With one processor picked out, the other slices are greyed: ArcGIS effects do not dim parts of a group.
 */
export function clusterReduction(processors: readonly Processor[], withCount: boolean, iso: number | null): FeatureReductionClusterProperties & { type: 'cluster' } {
  return {
    type: 'cluster',
    maxScale: UNGROUP_SCALE,
    clusterRadius: '80px',
    clusterMinSize: '28px',
    clusterMaxSize: '60px',
    fields: [
      { name: 'farm_total', statisticType: 'count' },
      { name: 'herd_total', onStatisticField: 'herd', statisticType: 'sum' },
      { name: 'litres_total', onStatisticField: 'litres', statisticType: 'sum' },
      ...processors.map((_, i) => ({
        name: `proc_${i}`,
        statisticType: 'sum' as const,
        onStatisticExpression: { expression: `IIf($feature.proc == ${i}, 1, 0)`, returnType: 'number' as const },
      })),
    ],
    renderer: {
      type: 'pie-chart',
      attributes: processors.map((p, i) => ({ field: `proc_${i}`, label: p.name, color: iso === null || iso === i ? seriesColour(i) : token('--dimmed') })),
      holePercentage: 0.62,
      backgroundFillSymbol: { type: 'simple-fill', color: token('--bg-app'), outline: { color: token('--halo'), width: 1 } },
      outline: { color: token('--halo'), width: 1.5 },
    },
    labelingInfo: withCount
      ? [{
          deconflictionStrategy: 'none',
          labelPlacement: 'center-center',
          labelExpressionInfo: { expression: "Text($feature.farm_total, '#,###')" },
          symbol: { type: 'text', color: token('--on-map'), font: { size: 9, weight: 'bold' } },
        }]
      : [],
    popupTemplate: clusterPopup(processors),
  };
}
