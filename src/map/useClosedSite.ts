import Graphic from '@arcgis/core/Graphic.js';
import Point from '@arcgis/core/geometry/Point.js';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import { useEffect, type RefObject } from 'react';
import { useDataStore } from '../state/dataStore';
import { useScenarioStore } from '../state/scenarioStore';
import { token } from './theme';
import type { MapElement } from './types';

/** Crosses out the site a scenario has closed, so it reads by shape as well as colour. */
export function useClosedSite(ref: RefObject<MapElement | null>, drawn: boolean) {
  const processors = useDataStore((s) => s.data?.processors);
  const scenario = useScenarioStore((s) => s.scenario);
  const plant = scenario.kind === 'outage' ? scenario.plant : null;
  useEffect(() => {
    const map = ref.current?.map;
    const site = processors?.flatMap((p) => p.sites).find((s) => s.name === plant);
    if (!drawn || !map || !site) return;
    const layer = new GraphicsLayer({ title: 'Closed site' });
    const geometry = new Point({ latitude: site.lat, longitude: site.lon });
    const mark = (style: 'circle' | 'x', size: number, colour: string, width: number) =>
      new Graphic({ geometry, symbol: { type: 'simple-marker', style, size, color: [0, 0, 0, 0], outline: { color: token(colour), width } } });
    layer.addMany([mark('circle', 28, '--halo', 6), mark('circle', 28, '--risk', 3), mark('x', 14, '--halo', 6), mark('x', 14, '--risk', 3)]);
    map.add(layer);
    return () => {
      map.remove(layer);
      layer.destroy();
    };
  }, [ref, drawn, processors, plant]);
}
