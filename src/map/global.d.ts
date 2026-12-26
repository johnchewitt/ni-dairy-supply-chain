import type MapView from '@arcgis/core/views/MapView.js';

declare global {
  interface Window { __demoView?: MapView }
}
