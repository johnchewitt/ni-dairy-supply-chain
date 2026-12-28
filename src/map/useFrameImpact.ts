import Extent from '@arcgis/core/geometry/Extent.js';
import { useEffect, useRef, type RefObject } from 'react';
import { reducedMotion } from '../app/reducedMotion';
import { useImpact } from '../state/useImpact';
import { useUiStore } from '../state/uiStore';
import { farmBounds } from './extent';
import type { MapElement } from './types';

/** Goes to the farms a scenario touches when asked, so they are big enough to see on a phone. */
export function useFrameImpact(ref: RefObject<MapElement | null>, drawn: boolean) {
  const asked = useUiStore((s) => s.frameImpact);
  const impact = useImpact();
  const latest = useRef(impact);
  // Runs before the effect below, which is only set off by being asked.
  useEffect(() => { latest.current = impact; }, [impact]);
  useEffect(() => {
    const view = ref.current?.view;
    const bounds = farmBounds(latest.current?.farms ?? []);
    if (!asked || !drawn || !view || !bounds) return;
    // Another move can interrupt this one, which is harmless.
    view.goTo(new Extent(bounds).expand(1.15), { animate: !reducedMotion() }).catch(() => undefined);
  }, [ref, asked, drawn]);
}
