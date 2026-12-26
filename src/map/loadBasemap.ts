import Basemap from '@arcgis/core/Basemap.js';
import type Layer from '@arcgis/core/layers/Layer.js';
import type VectorTileLayer from '@arcgis/core/layers/VectorTileLayer.js';
import type WebTileLayer from '@arcgis/core/layers/WebTileLayer.js';
import esriRequest from '@arcgis/core/request.js';
import type { BasemapId } from './basemaps';

// The level 8 tile over Northern Ireland, used to confirm that tiles can be fetched.
const [LEVEL, ROW, COLUMN] = [8, 81, 123];

function sampleTile(layer: Layer) {
  // Checked by type first: vector tile layers also have a getTileUrl, which builds something else.
  if (layer.type === 'vector-tile') {
    const service = (layer as VectorTileLayer).currentStyleInfo.serviceUrl;
    return service ? `${service.replace(/\/?$/, '/')}tile/${LEVEL}/${ROW}/${COLUMN}.pbf` : null;
  }
  return 'getTileUrl' in layer ? (layer as WebTileLayer).getTileUrl(LEVEL, ROW, COLUMN) : null;
}

// esriRequest makes the request as the layer itself would, including the upgrade to https.
async function checkTiles(layer: Layer) {
  const url = sampleTile(layer);
  if (url) await esriRequest(url, { responseType: 'array-buffer', timeout: 10_000 });
}

/** A basemap can load its description while every tile request fails, so one tile is fetched too. */
export async function loadBasemap(id: BasemapId) {
  const basemap = Basemap.fromId(id);
  if (!basemap) throw new Error(`Unknown basemap ${id}`);
  await basemap.load();
  await Promise.all([...basemap.baseLayers, ...basemap.referenceLayers].map((layer) => layer.load()));
  await Promise.all(basemap.baseLayers.toArray().map(checkTiles));
  return basemap;
}
