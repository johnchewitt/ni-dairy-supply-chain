import { useEffect } from 'react';
import { focusToggle } from '../components/nav/focusToggle';
import { NARROW_QUERY, useUiStore } from '../state/uiStore';

/** Keeps panel state in step with the screen width, and lets Escape close an overlay. */
export function useResponsivePanels() {
  useEffect(() => {
    const query = window.matchMedia(NARROW_QUERY);
    const sync = () => useUiStore.getState().setNarrow(query.matches);
    const onKey = (event: KeyboardEvent) => {
      const { narrow, open, close } = useUiStore.getState();
      if (event.key !== 'Escape' || event.defaultPrevented || !narrow) return;
      const panel = open.filters ? 'filters' : open.insights ? 'insights' : null;
      if (!panel) return;
      close(panel);
      focusToggle(panel);
    };
    sync();
    query.addEventListener('change', sync);
    window.addEventListener('keydown', onKey);
    return () => {
      query.removeEventListener('change', sync);
      window.removeEventListener('keydown', onKey);
    };
  }, []);
}
