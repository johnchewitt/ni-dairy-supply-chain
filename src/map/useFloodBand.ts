import Graphic from '@arcgis/core/Graphic.js';
import Color from '@arcgis/core/Color.js';
import Polygon from '@arcgis/core/geometry/Polygon.js';
import Polyline from '@arcgis/core/geometry/Polyline.js';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import { useEffect, type RefObject } from 'react';
import { fromPlane, toPlane, type LatLon } from '../scenario/corridor';
import { useDataStore } from '../state/dataStore';
import { useScenarioStore } from '../state/scenarioStore';
import { token } from './theme';
import type { MapElement } from './types';

/** The area a corridor's farms were taken from, worked out in the same flat frame as the flags. */
async function bandOf(line: readonly LatLon[], km: number) {
  // Loaded only when a flood is chosen: a fixed import would add hundreds of kB to every visit.
  const bufferOperator = await import('@arcgis/core/geometry/operators/bufferOperator.js');
  // The reference only tells the operator that these are flat metres.
  const flat = new Polyline({ paths: [line.map(toPlane)], spatialReference: { wkid: 3857 } });
  const buffered = bufferOperator.execute(flat, km * 1000) as Polygon;
  const rings = buffered.rings.map((ring) => ring.map(([x, y]) => [...fromPlane(x!, y!)].reverse()));
  return new Polygon({ rings, spatialReference: { wkid: 4326 } });
}

function bandGraphics(geometry: Polygon) {
  const fill = new Color(token('--risk'));
  fill.a = 0.14;
  return [
    new Graphic({ geometry, symbol: { type: 'simple-fill', color: fill, outline: { color: token('--halo'), width: 3 } } }),
    new Graphic({ geometry, symbol: { type: 'simple-fill', style: 'none', outline: { color: token('--risk'), width: 1.5, style: 'dash' } } }),
  ];
}

/** Draws the flood scenario's centre line and band under the farms, so the assumption can be seen. */
export function useFloodBand(ref: RefObject<MapElement | null>, drawn: boolean) {
  const data = useDataStore((s) => s.data);
  const scenario = useScenarioStore((s) => s.scenario);
  const corridor = scenario.kind === 'flood' ? scenario.corridor : null;
  useEffect(() => {
    const map = ref.current?.map;
    const line = corridor === null ? undefined : data?.assumptions.flood_lines[data.corridors[corridor] ?? ''];
    if (!drawn || !map || !data || !line) return;
    let cancelled = false;
    const centre = new Polyline({ paths: [line.map(([lat, lon]) => [lon, lat])], spatialReference: { wkid: 4326 } });
    const layer = new GraphicsLayer({ title: 'Flood corridor' });
    layer.addMany([
      new Graphic({ geometry: centre, symbol: { type: 'simple-line', color: token('--halo'), width: 4 } }),
      new Graphic({ geometry: centre, symbol: { type: 'simple-line', color: token('--cyan-200'), width: 2 } }),
    ]);
    const farms = map.layers.findIndex((l) => l.title === 'Dairy farms (synthetic)');
    map.add(layer, Math.max(farms, 0));
    // If the buffering code cannot be downloaded, the centre line still shows where the corridor runs.
    bandOf(line, data.assumptions.flood_buffer_km)
      .then((band) => {
        if (!cancelled) layer.graphics.addMany(bandGraphics(band), 0);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      map.remove(layer);
      layer.destroy();
    };
  }, [ref, drawn, data, corridor]);
}
