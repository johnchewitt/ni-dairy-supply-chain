import Extent from '@arcgis/core/geometry/Extent.js';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useMediaQuery } from '../app/useMediaQuery';
import { useUiStore } from '../state/uiStore';
import { NORTHERN_IRELAND } from './extent';
import type { MapElement } from './types';

/** A phone held sideways: little height, and panels that open over the map. */
export function useSideways() {
  const narrow = useUiStore((s) => s.narrow);
  return useMediaQuery('(max-height: 500px) and (min-width: 600px)') && narrow;
}

/**
 * Keeps Northern Ireland framed in the space the floating panels leave free. The padding is handed
 * to the map element as it is built, so the map's own controls do not jump once it has started.
 */
export function useViewPadding(ref: RefObject<MapElement | null>, ready: boolean) {
  const open = useUiStore((s) => s.open);
  const narrow = useUiStore((s) => s.narrow);
  // Matches the panel width breakpoint in app.css.
  const wide = useMediaQuery('(min-width: 1200px)');
  const short = useMediaQuery('(max-height: 500px)');
  const sideways = useSideways();
  const framed = useRef(false);
  const side = (isOpen: boolean, size: number) => (isOpen && !narrow ? size : 0);
  const top = short ? 64 : wide || narrow ? 100 : 170;
  const insights = side(open.insights, wide ? 364 : 284);
  // On wide screens the legend stands open, and on a phone held sideways the map controls sit on the left.
  const left = sideways ? 260 : side(open.filters, wide ? 324 : 264) + (wide && !narrow ? 160 : 0);
  const right = sideways ? 44 : insights;
  const padding = useMemo(() => ({ top, left, right, bottom: 20 }), [top, left, right]);
  useEffect(() => {
    const view = ref.current?.view;
    if (!ready || !view) return;
    if (!framed.current) {
      framed.current = true;
      // The first framing can be interrupted by a resize, which is harmless.
      view.goTo(new Extent(NORTHERN_IRELAND), { animate: false }).catch(() => undefined);
    }
  }, [ref, ready]);
  // The map buttons are pushed in by the same amount, to stay clear of the right-hand panel.
  return { padding, toolsOffset: insights };
}
