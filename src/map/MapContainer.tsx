import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';
import SpatialReference from '@arcgis/core/geometry/SpatialReference.js';
import TileInfo from '@arcgis/core/layers/support/TileInfo.js';
import { useRef, useState } from 'react';
import { ErrorState, LoadingState } from '../components/common/States';
import { useDataStore } from '../state/dataStore';
import { BasemapPicker } from './BasemapPicker';
import { hasWebGL2 } from './hasWebGL2';
import { HomeButton } from './HomeButton';
import type { MapElement } from './types';
import { useBasemap } from './useBasemap';
import { useFarmSelection } from './useFarmSelection';
import { useFloodBand } from './useFloodBand';
import { useFrameImpact } from './useFrameImpact';
import { useClosedSite } from './useClosedSite';
import { useHighlight } from './useHighlight';
import { useMapLayers } from './useMapLayers';
import { usePopupOpen } from './usePopupOpen';
import { useSiteHighlight } from './useSiteHighlight';
import { useSideways, useViewPadding } from './useViewPadding';

// The starting view is defined once, outside the component. A new array on each render would
// make React apply it again and move the map away from where the user left it.
const START_CENTRE: [number, number] = [-6.7, 54.65];
const START_SCALE = 2_300_000;
const WEB_MERCATOR = SpatialReference.WebMercator;
// Standard web map zoom levels, set up front. The basemap arrives after the view, and until then
// there would be no levels to zoom to.
// The cast is needed because the type asks for read-only properties that the view fills in.
const LODS = TileInfo.create({ spatialReference: WEB_MERCATOR }).lods;
const CONSTRAINTS = { lods: LODS, snapToZoom: true } as MapElement['constraints'];
// Whole zoom levels double each time, too coarse for a map a couple of hundred pixels high.
const SIDEWAYS_CONSTRAINTS = { lods: LODS, snapToZoom: false } as MapElement['constraints'];

const MAP_ARIA = { label: 'Map of dairy farms (synthetic). Arrow keys move the map; plus and minus zoom.' };

/** The focus ring belongs to keyboard users. The browser knows which they are, but only inside the map's own parts. */
function showKeyFocus(map: MapElement) {
  const inner = map.shadowRoot?.activeElement;
  // Only the map surface itself: links and buttons inside the map draw their own ring.
  map.toggleAttribute('data-keyfocus', inner?.getAttribute('role') === 'application' && inner.matches(':focus-visible'));
}

const NO_WEBGL = 'This browser cannot draw the map because 3D graphics (WebGL 2) is switched off or not supported. Turn on hardware acceleration, or try another browser or device.';

export function MapContainer() {
  const [supported] = useState(hasWebGL2);
  if (supported) return <LiveMap />;
  return (
    <div className="map-root">
      <div className="map-overlay">
        <ErrorState title="Map unavailable" cause={NO_WEBGL} onRetry={() => window.location.reload()} />
      </div>
    </div>
  );
}

/** The one map in the app. It is mounted once; React state flows into it through the hooks. */
function LiveMap() {
  const ref = useRef<MapElement>(null);
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState('');
  const { status, data, error, load } = useDataStore();
  const sideways = useSideways();
  const { padding, toolsOffset } = useViewPadding(ref, ready);
  const drawing = useMapLayers(ref, ready, data);
  useFarmSelection(ref, ready && drawing === 'drawn');
  useSiteHighlight(ref, ready && drawing === 'drawn');
  useHighlight(ref, ready && drawing === 'drawn');
  useClosedSite(ref, ready && drawing === 'drawn');
  useFloodBand(ref, ready && drawing === 'drawn');
  useFrameImpact(ref, drawing === 'drawn');
  const notice = useBasemap(ref, ready);
  const popupOpen = usePopupOpen(ref, ready);

  return (
    <div className="map-root" data-ready={ready} data-popup={popupOpen}>
      <arcgis-map
        ref={ref}
        aria={MAP_ARIA}
        padding={padding}
        onFocus={(e) => showKeyFocus(e.currentTarget)}
        onBlur={(e) => e.currentTarget.removeAttribute('data-keyfocus')}
        spatialReference={WEB_MERCATOR}
        constraints={sideways ? SIDEWAYS_CONSTRAINTS : CONSTRAINTS}
        center={START_CENTRE}
        scale={START_SCALE}
        onarcgisViewReadyChange={() => {
          setReady(Boolean(ref.current?.ready));
          // Browser tests need the view to turn farm positions into screen positions.
          if (navigator.webdriver) window.__demoView = ref.current?.view;
        }}
        onarcgisViewReadyError={() => setFailure('The map could not start. Check the connection and that this browser supports WebGL 2.')}
      >
        <div slot="bottom-right" className="map-tools" style={{ marginRight: toolsOffset }}>
          <HomeButton map={ref} />
          <arcgis-zoom />
        </div>
      </arcgis-map>
      <BasemapPicker />
      {notice && <p className="map-notice" role="status">{notice}</p>}
      <div className="map-overlay">
        {failure ? (
          <ErrorState title="Map unavailable" cause={failure} onRetry={() => window.location.reload()} />
        ) : status === 'error' ? (
          <ErrorState title="Farm data unavailable" cause={error} onRetry={() => void load()} />
        ) : drawing === 'stalled' ? (
          <ErrorState title="Map unavailable" cause="The farms could not be drawn. Check the connection, then try again." onRetry={() => window.location.reload()} />
        ) : !ready || drawing === 'waiting' ? (
          <LoadingState label="Loading the map and farm data" />
        ) : null}
      </div>
    </div>
  );
}
