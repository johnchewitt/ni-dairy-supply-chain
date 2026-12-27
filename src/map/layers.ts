import esriConfig from '@arcgis/core/config.js';
import Graphic from '@arcgis/core/Graphic.js';
import Point from '@arcgis/core/geometry/Point.js';
import Polyline from '@arcgis/core/geometry/Polyline.js';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import type { Dataset } from '../data/loadFarms';
import { farmPopup } from './popups';
import { seriesColour, token } from './theme';

function farmsLayer({ farms, processors, assumptions }: Dataset) {
  const symbol = (i: number) => ({ type: 'simple-marker' as const, color: seriesColour(i), size: 4, outline: { color: token('--halo'), width: 0.8 } });
  const text = (name: string) => ({ name, type: 'string' as const });
  const num = (name: string, type: 'integer' | 'double' = 'integer') => ({ name, type });
  return new FeatureLayer({
    title: 'Dairy farms (synthetic)',
    objectIdField: 'oid',
    geometryType: 'point',
    spatialReference: { wkid: 4326 },
    fields: [{ name: 'oid', type: 'oid' }, text('id'), text('lgd'), text('dvo'), num('herd'), num('litres', 'double'), num('proc'), text('plant'), num('km', 'double'), num('tb', 'double'), num('flood')],
    outFields: ['*'],
    source: farms.map(({ lat, lon, ...rest }, i) => new Graphic({ geometry: new Point({ latitude: lat, longitude: lon }), attributes: { oid: i + 1, ...rest } })),
    renderer: {
      type: 'unique-value',
      field: 'proc',
      uniqueValueInfos: processors.map((p, i) => ({ value: i, label: p.name, symbol: symbol(i) })),
      visualVariables: [{ type: 'size', field: 'litres', stops: [{ value: 100000, size: 3 }, { value: 1000000, size: 5 }, { value: 4000000, size: 10 }] }],
    },
    popupTemplate: farmPopup(processors, assumptions),
  });
}

/**
 * ArcGIS text symbols need glyphs from Esri's font server. If it is unreachable, a text graphic makes
 * every hit test throw, which stops all popups. So names are only drawn once the font is known to load.
 */
export async function labelFontAvailable() {
  try {
    const response = await fetch(`${esriConfig.fontsUrl}/arial-unicode-ms-bold/0-255.pbf`);
    return response.ok;
  } catch {
    return false;
  }
}

// Names sit above their marker, except the two cross-border points, which would collide with neighbours.
function labelPlacement(name: string) {
  if (!name.startsWith('Cross-border')) return { yoffset: 12 };
  if (name.includes('NW')) return { horizontalAlignment: 'right' as const, verticalAlignment: 'middle' as const, xoffset: -12 };
  return { yoffset: -20 };
}

// Labels sit in their own layer so that they can be left out.
function siteLayers({ processors }: Dataset) {
  const markers = new GraphicsLayer({ title: 'Processor sites' });
  // Names would pile up on top of each other when zoomed far out, as on phones and tablets.
  const labels = new GraphicsLayer({ title: 'Processor site names', minScale: 2_500_000 });
  processors.forEach((p, i) => {
    for (const site of p.sites) {
      const geometry = new Point({ latitude: site.lat, longitude: site.lon });
      const attributes = { site: site.name, processor: p.name };
      markers.add(new Graphic({
        geometry, attributes,
        symbol: { type: 'simple-marker', style: 'diamond', size: 18, color: seriesColour(i), outline: { color: token('--on-map'), width: 2 } },
        popupTemplate: { title: '{site}', content: '{processor} collection site. Location approximate.' },
      }));
      labels.add(new Graphic({
        geometry, attributes,
        symbol: { type: 'text', // Shortened so that it fits beside the panels; the popup keeps the full name.
        text: site.name.replace(' (to ROI plants)', '').replace('Cross-border collection', 'Cross-border'), color: token('--on-map'), haloColor: token('--halo'), haloSize: 2, ...labelPlacement(site.name), font: { size: 10, weight: 'bold' } },
      }));
    }
  });
  return [markers, labels];
}

function districtsLayer({ districts }: Dataset) {
  const layer = new GraphicsLayer({ title: 'Council districts' });
  const paths = districts.features.flatMap(({ geometry }) => (geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()));
  const geometry = new Polyline({ paths, spatialReference: { wkid: 4326 } });
  // A dark casing under a light line stays visible on dark, light and imagery basemaps.
  layer.add(new Graphic({ geometry, symbol: { type: 'simple-line', color: token('--halo'), width: 2.6 } }));
  layer.add(new Graphic({ geometry, symbol: { type: 'simple-line', color: token('--cyan-400'), width: 0.9 } }));
  return layer;
}

export function buildLayers(data: Dataset) {
  const farms = farmsLayer(data);
  const [markers, labels] = siteLayers(data);
  return { farms, all: [districtsLayer(data), farms, markers!], labels: labels! };
}
