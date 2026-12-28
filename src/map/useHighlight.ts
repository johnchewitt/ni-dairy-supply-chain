import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import FeatureEffect from '@arcgis/core/layers/support/FeatureEffect.js';
import FeatureFilter from '@arcgis/core/layers/support/FeatureFilter.js';
import type FeatureLayerView from '@arcgis/core/views/layers/FeatureLayerView.js';
import { useEffect, type RefObject } from 'react';
import { useDataStore } from '../state/dataStore';
import { useImpact } from '../state/useImpact';
import { useUiStore } from '../state/uiStore';
import { token } from './theme';
import type { MapElement } from './types';

const FADED = 'grayscale(100%) opacity(18%)';

/**
 * Fades the farms that are not being talked about: those a scenario does not touch, and those of
 * processors other than the one picked out. Filters still decide which farms are there at all.
 */
export function useHighlight(ref: RefObject<MapElement | null>, drawn: boolean) {
  const farms = useDataStore((s) => s.data?.farms);
  const iso = useUiStore((s) => s.iso);
  const impact = useImpact();
  useEffect(() => {
    const view = ref.current?.view;
    const layer = view && (view.map?.layers.find((l) => l.title === 'Dairy farms (synthetic)') as FeatureLayer | undefined);
    if (!drawn || !view || !layer || !farms) return;
    let cancelled = false;
    let effect: FeatureEffect | null = null;
    if (impact) {
      // The farms the engine returned, narrowed to a picked-out processor. Object ids are list positions from 1.
      const hit = new Set(impact.farms.filter((f) => iso === null || f.proc === iso));
      const objectIds = farms.flatMap((farm, i) => (hit.has(farm) ? [i + 1] : []));
      // An empty list of ids would mean every farm.
      const filter = new FeatureFilter(objectIds.length ? { objectIds } : { where: '1=0' });
      effect = new FeatureEffect({ filter, includedEffect: `drop-shadow(0px 0px 4px ${token('--risk')})`, excludedEffect: FADED });
    } else if (iso !== null) {
      effect = new FeatureEffect({ filter: new FeatureFilter({ where: `proc = ${iso}` }), excludedEffect: FADED });
    }
    void view.whenLayerView(layer).then((layerView) => {
      if (!cancelled) (layerView as unknown as FeatureLayerView).featureEffect = effect;
    });
    return () => {
      cancelled = true;
    };
  }, [ref, drawn, farms, iso, impact]);

  // A farm popup states its place in the scenario, so it is closed when the scenario result changes.
  useEffect(() => {
    const view = ref.current?.view;
    return () => {
      const popup = view?.popup;
      if (popup?.visible && popup.selectedFeature?.attributes?.id) view?.closePopup();
    };
  }, [ref, impact]);
}
