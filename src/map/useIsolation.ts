import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import FeatureEffect from '@arcgis/core/layers/support/FeatureEffect.js';
import FeatureFilter from '@arcgis/core/layers/support/FeatureFilter.js';
import type FeatureLayerView from '@arcgis/core/views/layers/FeatureLayerView.js';
import { useEffect, type RefObject } from 'react';
import { useUiStore } from '../state/uiStore';
import type { MapElement } from './types';

/** Dims the farms of every processor but the one picked out. Filters still decide which farms are there. */
export function useIsolation(ref: RefObject<MapElement | null>, drawn: boolean) {
  const iso = useUiStore((s) => s.iso);
  useEffect(() => {
    const view = ref.current?.view;
    const layer = view && (view.map?.layers.find((l) => l.title === 'Dairy farms (synthetic)') as FeatureLayer | undefined);
    if (!drawn || !view || !layer) return;
    let cancelled = false;
    const effect = iso === null ? null : new FeatureEffect({ filter: new FeatureFilter({ where: `proc = ${iso}` }), excludedEffect: 'grayscale(100%) opacity(18%)' });
    void view.whenLayerView(layer).then((layerView) => {
      if (!cancelled) (layerView as unknown as FeatureLayerView).featureEffect = effect;
    });
    return () => {
      cancelled = true;
    };
  }, [ref, drawn, iso]);
}
