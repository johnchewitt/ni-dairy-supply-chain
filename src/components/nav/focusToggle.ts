import type { SidePanelName } from '../../state/uiStore';

/** Returns keyboard focus to the rail button that controls a panel. */
export function focusToggle(panel: SidePanelName) {
  const button = document.getElementById(`toggle-${panel}`) as (HTMLElement & { setFocus?: () => Promise<void> }) | null;
  void button?.setFocus?.();
}
