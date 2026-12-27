import Extent from '@arcgis/core/geometry/Extent.js';
import { useEffect, useRef, type RefObject } from 'react';
import { useMediaQuery } from '../app/useMediaQuery';
import { useUiStore } from '../state/uiStore';
import type { MapElement } from './types';

const NORTHERN_IRELAND = { xmin: -8.2, ymin: 54.0, xmax: -5.4, ymax: 55.3, spatialReference: { wkid: 4326 } };

/** Keeps Northern Ireland framed in the space the floating panels leave free. */
export function useViewPadding(ref: RefObject<MapElement | null>, ready: boolean) {
  const open = useUiStore((s) => s.open);
  const narrow = useUiStore((s) => s.narrow);
  // Matches the panel width breakpoint in app.css.
  const wide = useMediaQuery('(min-width: 1200px)');
  const framed = useRef(false);
  useEffect(() => {
    const view = ref.current?.view;
    if (!ready || !view) return;
    const side = (isOpen: boolean, size: number) => (isOpen && !narrow ? size : 0);
    Object.assign(view, {
      padding: { top: wide || narrow ? 100 : 170, // On wide screens the legend stands open, so the map is framed clear of it.
      left: side(open.filters, wide ? 324 : 264) + (wide && !narrow ? 160 : 0), right: side(open.insights, wide ? 364 : 284), bottom: 20 },
    });
    // Keeps the zoom buttons clear of the right-hand panel.
    ref.current?.querySelector<HTMLElement>('arcgis-zoom')?.style.setProperty('margin-right', `${side(open.insights, wide ? 364 : 284)}px`);
    if (!framed.current) {
      framed.current = true;
      // The first framing can be interrupted by a resize, which is harmless.
      view.goTo(new Extent(NORTHERN_IRELAND), { animate: false }).catch(() => undefined);
    }
  }, [ref, ready, open.filters, open.insights, narrow, wide]);
}
