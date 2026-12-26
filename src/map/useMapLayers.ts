import { useEffect, useState, type RefObject } from 'react';
import type { Dataset } from '../data/loadFarms';
import { buildLayers, labelFontAvailable } from './layers';
import type { MapElement } from './types';

/** `stalled` means the farms never appeared, usually because ArcGIS could not fetch its own files. */
export type FarmDrawing = 'waiting' | 'drawn' | 'stalled';
const STALL_AFTER_MS = 30_000;

export function useMapLayers(ref: RefObject<MapElement | null>, ready: boolean, data: Dataset | null) {
  const [drawing, setDrawing] = useState<FarmDrawing>('waiting');
  useEffect(() => {
    const element = ref.current;
    const map = element?.map;
    if (!ready || !map || !data) return;
    const { farms, all: layers, labels } = buildLayers(data);
    map.addMany(layers);
    let cancelled = false;
    void labelFontAvailable().then((ok) => {
      if (cancelled || !ok) return;
      map.add(labels);
      layers.push(labels);
    });
    const timer = window.setTimeout(() => setDrawing('stalled'), STALL_AFTER_MS);
    element.view
      .whenLayerView(farms)
      .then(() => {
        if (cancelled) return;
        window.clearTimeout(timer);
        // Lets the browser tests wait for farms to be drawn.
        element.setAttribute('data-farm-count', String(data.farms.length));
        setDrawing('drawn');
      })
      .catch(() => {
        if (!cancelled) setDrawing('stalled');
      });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      map.removeMany(layers);
      layers.forEach((layer) => layer.destroy());
      labels.destroy();
      element.removeAttribute('data-farm-count');
    };
  }, [ref, ready, data]);
  return drawing;
}
