import * as reactiveUtils from '@arcgis/core/core/reactiveUtils.js';
import { useEffect, useState, type RefObject } from 'react';
import type { MapElement } from './types';

/** True while a popup is showing, so that small screens can move map controls out of its way. */
export function usePopupOpen(ref: RefObject<MapElement | null>, ready: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const view = ref.current?.view;
    if (!ready || !view) return;
    const handle = reactiveUtils.watch(() => Boolean(view.popup?.visible), setOpen, { initial: true });
    return () => handle.remove();
  }, [ref, ready]);
  return open;
}
