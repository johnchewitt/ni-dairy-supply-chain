import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Dataset } from '../data/loadFarms';
import { isActive } from '../scenario/engine';
import { useScenarioStore } from '../state/scenarioStore';
import { useUiStore } from '../state/uiStore';
import { clusterReduction } from './cluster';
import { buildLayers, highlightSites, labelFontAvailable } from './layers';
import type { MapElement } from './types';

/** `stalled` means the farms never appeared, usually because ArcGIS could not fetch its own files. */
export type FarmDrawing = 'waiting' | 'drawn' | 'stalled';
const STALL_AFTER_MS = 30_000;

export function useMapLayers(ref: RefObject<MapElement | null>, ready: boolean, data: Dataset | null) {
  const [drawing, setDrawing] = useState<FarmDrawing>('waiting');
  const [fontLoads, setFontLoads] = useState(false);
  const farmsRef = useRef<FeatureLayer | null>(null);
  // Rings cannot show which of their farms a scenario touches, so farms are drawn singly while one is on.
  const scenarioOn = useScenarioStore((s) => isActive(s.scenario));
  const grouped = useUiStore((s) => s.grouped) && !scenarioOn;
  const iso = useUiStore((s) => s.iso);
  useEffect(() => {
    const element = ref.current;
    const map = element?.map;
    if (!ready || !map || !data) return;
    const { farms, all: layers, labels } = buildLayers(data);
    map.addMany(layers);
    farmsRef.current = farms;
    let cancelled = false;
    void labelFontAvailable().then((ok) => {
      if (cancelled || !ok) return;
      map.add(labels);
      layers.push(labels);
      setFontLoads(true);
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
      farmsRef.current = null;
      window.clearTimeout(timer);
      map.removeMany(layers);
      layers.forEach((layer) => layer.destroy());
      labels.destroy();
      element.removeAttribute('data-farm-count');
    };
  }, [ref, ready, data]);
  // Runs after the effect above, so a new farm layer is grouped as soon as it is made.
  useEffect(() => {
    const farms = farmsRef.current;
    if (farms && data) farms.featureReduction = grouped ? clusterReduction(data.processors, fontLoads, iso) : null;
  }, [ready, data, grouped, fontLoads, iso]);
  useEffect(() => {
    const map = ref.current?.map;
    if (map && data) highlightSites(map, iso);
  }, [ref, ready, data, fontLoads, iso]);
  return drawing;
}
