import Graphic from '@arcgis/core/Graphic.js';
import Point from '@arcgis/core/geometry/Point.js';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import { useEffect, type RefObject } from 'react';
import { useDataStore } from '../state/dataStore';
import { useFilterStore } from '../state/filterStore';
import { token } from './theme';
import type { MapElement } from './types';

/** Rings the collection site the farms are filtered to, so the map shows which one was chosen. */
export function useSiteHighlight(ref: RefObject<MapElement | null>, drawn: boolean) {
  const processors = useDataStore((s) => s.data?.processors);
  const plant = useFilterStore((s) => s.filters.plant);
  useEffect(() => {
    const map = ref.current?.map;
    const site = processors?.flatMap((p) => p.sites).find((s) => s.name === plant);
    if (!drawn || !map || !site) return;
    const layer = new GraphicsLayer({ title: 'Chosen site' });
    const geometry = new Point({ latitude: site.lat, longitude: site.lon });
    const ring = (colour: string, width: number) =>
      new Graphic({ geometry, symbol: { type: 'simple-marker', style: 'circle', size: 34, color: [0, 0, 0, 0], outline: { color: token(colour), width } } });
    layer.addMany([ring('--halo', 5), ring('--on-map', 2)]);
    map.add(layer);
    return () => {
      map.remove(layer);
      layer.destroy();
    };
  }, [ref, drawn, processors, plant]);
}
