export const BASEMAPS = [
  { id: 'dark-gray-vector', label: 'Dark grey' },
  { id: 'osm', label: 'OpenStreetMap' },
  { id: 'satellite', label: 'Imagery' },
  { id: 'hybrid', label: 'Imagery with labels' },
  { id: 'gray-vector', label: 'Light grey' },
] as const;

export type BasemapId = (typeof BASEMAPS)[number]['id'];
export const DEFAULT_BASEMAP: BasemapId = 'dark-gray-vector';
