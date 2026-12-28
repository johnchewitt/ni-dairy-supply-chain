import type Point from '@arcgis/core/geometry/Point.js';
import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import FeatureFilter from '@arcgis/core/layers/support/FeatureFilter.js';
import type FeatureLayerView from '@arcgis/core/views/layers/FeatureLayerView.js';
import { useEffect, type RefObject } from 'react';
import { reducedMotion } from '../app/reducedMotion';
import { useDataStore } from '../state/dataStore';
import { useFilterStore } from '../state/filterStore';
import { useUiStore } from '../state/uiStore';
import { useFilteredFarms } from '../state/useFilteredFarms';
import type { MapElement } from './types';

const FARM_ZOOM = 15;
const layerNamed = (view: MapElement['view'], title: string) => view.map?.layers.find((l) => l.title === title);

/** Links the map with the rest of the app: applies the filters, selects sites on click, goes to a chosen farm. */
export function useFarmSelection(ref: RefObject<MapElement | null>, drawn: boolean) {
  const farms = useDataStore((s) => s.data?.farms);
  const filtered = useFilteredFarms();
  const focus = useUiStore((s) => s.focus);

  // The layer is never rebuilt: only what its view shows changes. Object ids are list positions from 1.
  useEffect(() => {
    const view = ref.current?.view;
    const layer = view && (layerNamed(view, 'Dairy farms (synthetic)') as FeatureLayer | undefined);
    if (!drawn || !view || !layer || !farms) return;
    let cancelled = false;
    let filter: FeatureFilter | null = null;
    if (filtered !== farms) {
      const keep = new Set(filtered);
      const objectIds = farms.flatMap((farm, i) => (keep.has(farm) ? [i + 1] : []));
      // An empty list of ids would mean no filter at all.
      filter = new FeatureFilter(objectIds.length ? { objectIds } : { where: '1=0' });
    }
    // Close only a popup the filters have made wrong: a group's totals, or a farm no longer shown.
    // Closing a site's popup while it is still opening raises an abort error.
    const open = view.popup?.selectedFeature;
    if (open && (open.isAggregate || (open.attributes.id && !filtered.some((f) => f.id === open.attributes.id)))) view.closePopup();
    void view.whenLayerView(layer).then((layerView) => {
      if (!cancelled) (layerView as unknown as FeatureLayerView).filter = filter;
    });
    return () => {
      cancelled = true;
    };
  }, [ref, drawn, farms, filtered]);

  useEffect(() => {
    const view = ref.current?.view;
    if (!drawn || !view) return;
    const handle = view.on('click', (event) => {
      const sites = layerNamed(view, 'Processor sites');
      if (!sites) return;
      void view.hitTest(event, { include: [sites] }).then(({ results }) => {
        const hit = results[0];
        if (hit?.type === 'graphic') useFilterStore.getState().setPlant(hit.graphic.attributes.site as string);
      });
    });
    return () => handle.remove();
  }, [ref, drawn]);

  useEffect(() => {
    const view = ref.current?.view;
    const layer = view && (layerNamed(view, 'Dairy farms (synthetic)') as FeatureLayer | undefined);
    const index = useDataStore.getState().data?.farms.findIndex((f) => f.id === focus?.id) ?? -1;
    if (!focus || !view || !layer || index < 0) return;
    void layer.queryFeatures({ objectIds: [index + 1], returnGeometry: true, outFields: ['*'] }).then(async ({ features }) => {
      const feature = features[0];
      if (!feature?.geometry) return;
      // Another choice can interrupt the move, which is harmless.
      await view.goTo({ target: feature.geometry, zoom: FARM_ZOOM }, { animate: !reducedMotion() }).catch(() => undefined);
      await view.openPopup({ features: [feature], location: feature.geometry as Point });
    });
  }, [ref, focus]);
}
