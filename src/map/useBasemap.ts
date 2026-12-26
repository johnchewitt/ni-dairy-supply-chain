import { useEffect, useRef, useState, type RefObject } from 'react';
import { useUiStore } from '../state/uiStore';
import { BASEMAPS, type BasemapId } from './basemaps';
import { loadBasemap } from './loadBasemap';
import type { MapElement } from './types';

/**
 * Puts the chosen basemap on the existing map. If it cannot load, the previous one stays;
 * if there is no previous one, the map carries on with a plain background.
 */
export function useBasemap(ref: RefObject<MapElement | null>, ready: boolean) {
  const chosen = useUiStore((s) => s.basemap);
  const setBasemap = useUiStore((s) => s.setBasemap);
  const shown = useRef<BasemapId | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const map = ref.current?.map;
    if (!ready || !map || chosen === shown.current) return;
    let cancelled = false;
    const label = BASEMAPS.find((b) => b.id === chosen)?.label ?? chosen;
    loadBasemap(chosen)
      .then((next) => {
        if (cancelled) return;
        map.basemap = next;
        shown.current = chosen;
        setNotice('');
      })
      .catch(() => {
        if (cancelled) return;
        if (!shown.current) {
          setNotice(`${label} could not be loaded. The map has no background until another basemap loads.`);
          return;
        }
        setNotice(`${label} could not be loaded. Showing the previous basemap.`);
        setBasemap(shown.current);
      });
    return () => {
      cancelled = true;
    };
  }, [chosen, ready, ref, setBasemap]);

  return notice;
}
