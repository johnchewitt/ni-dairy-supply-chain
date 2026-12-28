import Extent from '@arcgis/core/geometry/Extent.js';
import type { RefObject } from 'react';
import { reducedMotion } from '../app/reducedMotion';
import { NORTHERN_IRELAND } from './extent';
import type { MapElement } from './types';

/** The way back after zooming to a farm or panning away. */
export function HomeButton({ map }: { map: RefObject<MapElement | null> }) {
  const show = () => {
    const view = map.current?.view;
    if (!view) return;
    view.closePopup();
    // A second press or a drag can interrupt the move, which is harmless.
    view.goTo(new Extent(NORTHERN_IRELAND), { animate: !reducedMotion() }).catch(() => undefined);
  };
  return (
    <button type="button" className="map-home" aria-label="Show all of Northern Ireland" title="Show all of Northern Ireland" onClick={show}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 8l6-5.5L14 8M4 7v6.5h8V7" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
    </button>
  );
}
